using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Server.IIS;
using Microsoft.AspNetCore.Server.Kestrel.Core;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using System.Text;
using Tether2._0.Controllers;
using Tether2._0.Hubs;
using Tether2._0.Models;
using Tether2._0.Repositories;
using Tether2._0.Services;
using System.Net;
using System.Net.Sockets;

var builder = WebApplication.CreateBuilder(args);

// Initialize ConfigurationHelper with the builder's configuration
ConfigurationHelper.Initialize(builder.Configuration);

// Get local IP for CORS configuration
static string GetLocalIPAddress()
{
    try
    {
        using var socket = new Socket(AddressFamily.InterNetwork, SocketType.Dgram, 0);
        socket.Connect("8.8.8.8", 65530);
        var endPoint = socket.LocalEndPoint as IPEndPoint;
        return endPoint?.Address.ToString() ?? "192.168.1.17";
    }
    catch
    {
        return "192.168.1.17"; // fallback
    }
}

var localIP = GetLocalIPAddress();
Console.WriteLine($"[NETWORK] Detected local IP: {localIP}");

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

// Add HttpClient for WebRTC server communication
builder.Services.AddHttpClient();

// Environment-specific CORS Configuration
if (builder.Environment.IsProduction())
{
    Console.WriteLine("[PROD] Configuring CORS for production deployment");

    builder.Services.AddCors(options =>
    {
        options.AddPolicy("ProductionCors", policy =>
        {
            policy.WithOrigins(
                    "https://tether-nm.com:3000",
                    "https://tether-nm.com",
                    "http://tether-nm.com:3000",
                    "http://tether-nm.com",
                    "https://tether-nm.com:3000/"
                  )
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials();
        });
    });
    // Console.WriteLine("[PROD] Configuring CORS for production deployment - ALLOWING ALL (TEMPORARY)");
    
    // builder.Services.AddCors(options =>
    // {
    //     options.AddPolicy("ProductionCors", policy =>
    //     {
    //         policy.AllowAnyOrigin()
    //               .AllowAnyHeader()
    //               .AllowAnyMethod();
    //               // NOTE: Can't use .AllowCredentials() with .AllowAnyOrigin()
    //     });
    // });
}
else if (builder.Environment.IsDevelopment())
{
    Console.WriteLine("[DEV] Configuring CORS for HTTPS WebRTC development (voice chat support)");

    builder.Services.AddCors(options =>
    {
        options.AddPolicy("LocalNetworkCors", policy =>
        {
            policy.SetIsOriginAllowed(origin =>
            {
                if (string.IsNullOrEmpty(origin))
                {
                    Console.WriteLine("[CORS] Allowing null origin");
                    return true;
                }

                if (Uri.TryCreate(origin, UriKind.Absolute, out var uri))
                {
                    var host = uri.Host.ToLower();

                    // Allow localhost
                    if (host == "localhost" || host == "127.0.0.1" || host == "::1")
                    {
                        Console.WriteLine($"[CORS] Allowing localhost: {host}");
                        return true;
                    }

                    // Allow detected local IP
                    if (host == localIP.ToLower())
                    {
                        Console.WriteLine($"[CORS] Allowing detected IP: {host}");
                        return true;
                    }

                    // Allow any private IP
                    if (IPAddress.TryParse(host, out var ip))
                    {
                        var bytes = ip.GetAddressBytes();
                        if (bytes.Length == 4)
                        {
                            bool isPrivate = (bytes[0] == 192 && bytes[1] == 168) ||
                                           (bytes[0] == 10) ||
                                           (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31);

                            if (isPrivate)
                            {
                                Console.WriteLine($"[CORS] Allowing private IP: {host}");
                                return true;
                            }
                        }
                    }
                }

                Console.WriteLine($"[CORS] Rejecting origin: {origin}");
                return false;
            })
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials()
            .SetPreflightMaxAge(TimeSpan.FromMinutes(10))
            .WithExposedHeaders("*");
        });
    });
}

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
builder.Services.AddSingleton<ReportsController>();
// Note: Voice channels are now handled by the WebRTC server, not here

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
builder.Services.AddSingleton<ReportsService>();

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
builder.Services.AddSingleton<ReportsRepository>();

// Configure file upload limits for profile pictures (10MB limit)
builder.Services.Configure<IISServerOptions>(options =>
{
    options.MaxRequestBodySize = 10 * 1024 * 1024; // 10MB in bytes
});

builder.Services.Configure<KestrelServerOptions>(options =>
{
    options.Limits.MaxRequestBodySize = 10 * 1024 * 1024; // 10MB in bytes
});

builder.Services.Configure<FormOptions>(options =>
{
    options.ValueLengthLimit = int.MaxValue;
    options.MultipartBodyLengthLimit = 10 * 1024 * 1024; // 10MB in bytes
    options.MultipartHeadersLengthLimit = int.MaxValue;
});

// Register FileUploadService for profile picture management
builder.Services.AddSingleton<FileUploadService>();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    
    // Use CORS for local network development
    app.UseCors("LocalNetworkCors");
    Console.WriteLine("[OK] Local network CORS enabled - HTTPS support for WebRTC voice chat");
}
else
{
    // Use production CORS
    app.UseCors("ProductionCors");
    Console.WriteLine("[OK] Production CORS enabled - HTTPS only for WebRTC security");
    
    // Only redirect to HTTPS in production
    app.UseHttpsRedirection();
    Console.WriteLine("[HTTPS] Enforcing HTTPS redirection in production");
}

// Add static file serving for uploaded files (must be before authentication)
app.UseStaticFiles();
Console.WriteLine("[FILES] Static file serving enabled for uploads");

// In development, we start directly on HTTPS so no redirection needed
if (app.Environment.IsDevelopment())
{
    Console.WriteLine("[DEV] Starting directly on HTTPS - no redirection needed");
}

// Apparently the order matters here for adding authentication and authorization
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Map SignalR hub with the same CORS policy
if (app.Environment.IsDevelopment())
{
    app.MapHub<ChatHub>("/chathub").RequireCors("LocalNetworkCors");
}
else
{
    app.MapHub<ChatHub>("/chathub").RequireCors("ProductionCors");
}

// Log network information for easier testing
var urls = app.Urls;
Console.WriteLine("[SERVER] Server is listening on:");
foreach (var url in urls)
{
    Console.WriteLine($"   {url}");
}

Console.WriteLine($"\n[WEBRTC] Voice Chat Ready:");
Console.WriteLine($"   https://{localIP}:7136 (Network access)");
Console.WriteLine($"   https://localhost:7136 (Local access)");
Console.WriteLine($"\n[VOICE] WebRTC server expected at: http://localhost:8081");
Console.WriteLine($"[CERT] To trust development certificate:");
Console.WriteLine($"   dotnet dev-certs https --trust");

app.Run();

namespace Tether2._0
{
    public partial class Program { }
}
