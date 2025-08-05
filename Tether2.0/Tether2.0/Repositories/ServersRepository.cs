using Microsoft.AspNetCore.Hosting.Server;
using Npgsql;
using System.Collections.Generic;
using Tether2._0.Models;

namespace Tether2._0.Repositories
{
    public class ServersRepository
    {
        private readonly string _connStr;

        public ServersRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        public Server CreateServer(Server server)
        {
            string sql = @"
                INSERT INTO servers (name, invite_only, hero_img_url, icon_img_url)
                VALUES (@name, @invite_only, @hero_img_url, @icon_img_url)
                RETURNING id, name, invite_only, hero_img_url, icon_img_url
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@name", server.Name);
            cmd.Parameters.AddWithValue("@invite_only", server.InviteOnly);
            cmd.Parameters.AddWithValue("@hero_img_url", server.HeroImgUrl ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@icon_img_url", server.IconImgUrl ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Server
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader.GetString(reader.GetOrdinal("name")),
                    InviteOnly = reader.GetBoolean(reader.GetOrdinal("invite_only")),
                    HeroImgUrl = reader["hero_img_url"] as string,
                    IconImgUrl = reader["icon_img_url"] as string
                };
            }
            return null;
        }

        public Server GetServerById(int id)
        {
            string sql = "SELECT id, name, invite_only, hero_img_url, icon_img_url FROM servers WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Server
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader.GetString(reader.GetOrdinal("name")),
                    InviteOnly = reader.GetBoolean(reader.GetOrdinal("invite_only")),
                    HeroImgUrl = reader["hero_img_url"] as string,
                    IconImgUrl = reader["icon_img_url"] as string
                };
            }
            return null;
        }

        public IEnumerable<Server> GetAllServers()
        {
            var servers = new List<Server>();
            string sql = "SELECT id, name, invite_only, hero_img_url, icon_img_url FROM servers WHERE invite_only = FALSE";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                servers.Add(new Server
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader.GetString(reader.GetOrdinal("name")),
                    InviteOnly = reader.GetBoolean(reader.GetOrdinal("invite_only")),
                    HeroImgUrl = reader["hero_img_url"] as string,
                    IconImgUrl = reader["icon_img_url"] as string
                });
            }
            return servers;
        }

        public Server UpdateServer(Server server)
        {
            string sql = @"
                UPDATE servers
                SET name = @name, invite_only = @invite_only, hero_img_url = @hero_img_url, icon_img_url = @icon_img_url
                WHERE id = @id
                RETURNING id, name, invite_only, hero_img_url, icon_img_url
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", server.Id);
            cmd.Parameters.AddWithValue("@name", server.Name);
            cmd.Parameters.AddWithValue("@invite_only", server.InviteOnly);
            cmd.Parameters.AddWithValue("@hero_img_url", server.HeroImgUrl ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@icon_img_url", server.IconImgUrl ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Server
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader.GetString(reader.GetOrdinal("name")),
                    InviteOnly = reader.GetBoolean(reader.GetOrdinal("invite_only")),
                    HeroImgUrl = reader["hero_img_url"] as string,
                    IconImgUrl = reader["icon_img_url"] as string
                };
            }
            return null;
        }

        public bool DeleteServer(int id)
        {
            string sql = "DELETE FROM servers WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }

        public async Task<bool> UpdateServerHeroImageAsync(int serverId, string heroImageUrl)
        {
            string sql = @"
                UPDATE servers 
                SET hero_img_url = @heroImageUrl 
                WHERE id = @serverId
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@serverId", serverId);
            cmd.Parameters.AddWithValue("@heroImageUrl", heroImageUrl ?? (object)DBNull.Value);

            int affectedRows = await cmd.ExecuteNonQueryAsync();
            return affectedRows > 0;
        }

        public async Task<bool> UpdateServerIconImageAsync(int serverId, string iconImageUrl)
        {
            string sql = @"
                UPDATE servers 
                SET icon_img_url = @iconImageUrl 
                WHERE id = @serverId
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@serverId", serverId);
            cmd.Parameters.AddWithValue("@iconImageUrl", iconImageUrl ?? (object)DBNull.Value);

            int affectedRows = await cmd.ExecuteNonQueryAsync();
            return affectedRows > 0;
        }

        internal IEnumerable<Server> GetServersForUser(int id)
        {
            var servers = new List<Server>();
            string sql = @"
                SELECT s.id, s.name, s.invite_only, s.hero_img_url, s.icon_img_url
                FROM servers s
                INNER JOIN server_members sm ON s.id = sm.server_id
                WHERE sm.account_id = @user_id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@user_id", id);
            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                servers.Add(new Server
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader.GetString(reader.GetOrdinal("name")),
                    InviteOnly = reader.GetBoolean(reader.GetOrdinal("invite_only")),
                    HeroImgUrl = reader["hero_img_url"] as string,
                    IconImgUrl = reader["icon_img_url"] as string
                });
            }
            return servers;
        }

        internal IEnumerable<Server> SearchServersByName(string searchQuery)
        {
            var servers = new List<Server>();
            string sql = @"SELECT id, name, invite_only, hero_img_url, icon_img_url FROM servers WHERE name ILIKE @searchQuery";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@searchQuery", searchQuery);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                servers.Add(new Server
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty,
                    InviteOnly = reader.GetBoolean(reader.GetOrdinal("invite_only")),
                    HeroImgUrl = reader["hero_img_url"] as string,
                    IconImgUrl = reader["icon_img_url"] as string
                });
            }
            return servers;
        }
    }
}