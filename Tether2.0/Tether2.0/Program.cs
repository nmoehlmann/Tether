using Npgsql;
using Tether2._0.Controllers;
using Tether2._0.Models;
using Tether2._0.Repositories;
using Tether2._0.Services;

var builder = WebApplication.CreateBuilder(args);

// Creates connection to DB from appsettings.json
string connectionString = ConfigurationHelper.GetConnectionString("DefaultConnection");
await using var conn = new NpgsqlConnection(connectionString);
await conn.OpenAsync();
Console.WriteLine($"The PostgreSQL version: {conn.PostgreSqlVersion}");

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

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

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();

namespace Tether2._0
{
    public partial class Program { }
}
