using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using System.Text;
using Tether2._0.Controllers;
using Tether2._0.Hubs;
using Tether2._0.Models;
using Tether2._0.Repositories;
using Tether2._0.Services;

var builder = WebApplication.CreateBuilder(args);

// Creates connection to DB from appsettings.json
string connectionString = ConfigurationHelper.GetConnectionString("DefaultConnection");
await using var conn = new NpgsqlConnection(connectionString);
await conn.OpenAsync();
Console.WriteLine($"The PostgreSQL version: {conn.PostgreSqlVersion}");

// Validate JWT configuration - require proper setup, no fallbacks
var jwtKey = builder.Configuration["Jwt:Key"];
var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];

if (string.IsNullOrEmpty(jwtKey))
{
    throw new InvalidOperationException("JWT Key is not configured. Please add Jwt:Key to your appsettings.json");
}

if (string.IsNullOrEmpty(jwtIssuer))
{
    throw new InvalidOperationException("JWT Issuer is not configured. Please add Jwt:Issuer to your appsettings.json");
}

if (string.IsNullOrEmpty(jwtAudience))
{
    throw new InvalidOperationException("JWT Audience is not configured. Please add Jwt:Audience to your appsettings.json");
}

// Validate key length for security
if (jwtKey.Length < 32)
{
    throw new InvalidOperationException("JWT Key must be at least 32 characters long for security reasons");
}

Console.WriteLine("JWT Configuration validated successfully");

// Adds configuration for authentication using Jwt tokens for user logins
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme; // tells app to use JWT bearer tokens as method to ID users
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme; // specifies what happens when auth fails
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true, // verify token was signed with secret key
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.ASCII.GetBytes(jwtKey)), // the secret key here (no fallback)
        ValidateIssuer = true, // check that issuer matches app
        ValidIssuer = jwtIssuer, // expected iss value (no fallback)
        ValidateAudience = true, // check audience matches
        ValidAudience = jwtAudience, // audience value (no fallback)
        ValidateLifetime = true, // check if token is expired
        ClockSkew = TimeSpan.Zero // this makes it so there is a strict expiration for clock differences
    };

    // Configure JWT for SignalR. basically reads WebSocket parameter for JWT token
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;
            if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/chathub"))
            {
                context.Token = accessToken;
            }
            return Task.CompletedTask;
        }
    };
});

// registers Jwt service
builder.Services.AddSingleton<JwtService>();

builder.Services.AddAuthorization();

// Add services to the container
builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

// Add SignalR
builder.Services.AddSignalR();

// Add CORS for frontend
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:3000") // The React app URL
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials(); // Required for SignalR
    });
});


// Add models
builder.Services.AddSingleton<Account>();
builder.Services.AddSingleton<Friendship>();
builder.Services.AddSingleton<FriendRequest>();
builder.Services.AddSingleton<Server>();
builder.Services.AddSingleton<ServerMember>();
builder.Services.AddSingleton<Channel>();
builder.Services.AddSingleton<ChannelMessage>();
builder.Services.AddSingleton<GroupChat>();
builder.Services.AddSingleton<GroupChatMember>();
builder.Services.AddSingleton<GroupMessage>();
builder.Services.AddSingleton<DirectMessageThread>();
builder.Services.AddSingleton<DirectMessage>();

// Add controllers
builder.Services.AddSingleton<AccountsController>();
builder.Services.AddSingleton<FriendshipsController>();
builder.Services.AddSingleton<FriendRequestsController>();
builder.Services.AddSingleton<ServersController>();
builder.Services.AddSingleton<ServerMembersController>();
builder.Services.AddSingleton<ChannelsController>();
builder.Services.AddSingleton<ChannelMessagesController>();
builder.Services.AddSingleton<GroupChatsController>();
builder.Services.AddSingleton<GroupChatMembersController>();
builder.Services.AddSingleton<GroupMessagesController>();
builder.Services.AddSingleton<DirectMessageThreadsController>();
builder.Services.AddSingleton<DirectMessagesController>();

// Add services
builder.Services.AddSingleton<AccountsService>();
builder.Services.AddSingleton<FriendshipsService>();
builder.Services.AddSingleton<FriendRequestsService>();
builder.Services.AddSingleton<ServersService>();
builder.Services.AddSingleton<ServerMembersService>();
builder.Services.AddSingleton<ChannelsService>();
builder.Services.AddSingleton<ChannelMessagesService>();
builder.Services.AddSingleton<GroupChatsService>();
builder.Services.AddSingleton<GroupChatMembersService>();
builder.Services.AddSingleton<GroupMessagesService>();
builder.Services.AddSingleton<DirectMessageThreadsService>();
builder.Services.AddSingleton<DirectMessagesService>();

// Add repos
builder.Services.AddSingleton<AccountsRepository>();
builder.Services.AddSingleton<FriendshipsRepository>();
builder.Services.AddSingleton<FriendRequestsRepository>();
builder.Services.AddSingleton<ServersRepository>();
builder.Services.AddSingleton<ServerMembersRepository>();
builder.Services.AddSingleton<ChannelsRepository>();
builder.Services.AddSingleton<ChannelMessagesRepository>();
builder.Services.AddSingleton<GroupChatsRepository>();
builder.Services.AddSingleton<GroupChatMembersRepository>();
builder.Services.AddSingleton<GroupMessagesRepository>();
builder.Services.AddSingleton<DirectMessageThreadsRepository>();
builder.Services.AddSingleton<DirectMessagesRepository>();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Use CORS policy first
app.UseCors();

app.UseHttpsRedirection();

// Apparently the order matters here for adding authentication and authorization
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapHub<ChatHub>("/chathub");

app.Run();

namespace Tether2._0
{
    public partial class Program { }
}
