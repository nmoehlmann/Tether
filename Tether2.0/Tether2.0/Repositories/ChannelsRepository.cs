using Npgsql;
using Tether2._0.Models;

namespace Tether2._0.Repositories
{
    public class ChannelsRepository
    {
        private readonly string _connStr;
        public ChannelsRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }
        
        internal IEnumerable<Channel> GetChannelsForServer(int id)
        {
            var channels = new List<Channel>();
            string sql = @"
                SELECT ch.id, ch.server_id, ch.name, ch.is_private, ch.type
                FROM channels ch
                WHERE ch.server_id = @server_id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@server_id", id);
            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                channels.Add(new Channel
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader.GetString(reader.GetOrdinal("name")),
                    Server_id = reader.GetInt32(reader.GetOrdinal("server_id")),
                    IsPrivate = reader.GetBoolean(reader.GetOrdinal("is_private")),
                    Type = reader["type"] as string ?? "text"
                });
            }
            return channels;
        }

        internal Channel GetChannelById(int id)
        {
            string sql = @"
                SELECT ch.id, ch.server_id, ch.name, ch.is_private, ch.type
                FROM channels ch
                WHERE ch.id = @id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Channel
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader.GetString(reader.GetOrdinal("name")),
                    Server_id = reader.GetInt32(reader.GetOrdinal("server_id")),
                    IsPrivate = reader.GetBoolean(reader.GetOrdinal("is_private")),
                    Type = reader["type"] as string ?? "text"
                };
            }
            return null;
        }

        internal Channel CreateChannel(Channel channel)
        {
            string sql = @"
                INSERT INTO channels (server_id, name, is_private, type)
                VALUES (@server_id, @name, @is_private, @type)
                RETURNING id, server_id, name, is_private, type
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@server_id", channel.Server_id);
            cmd.Parameters.AddWithValue("@name", channel.Name ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@is_private", channel.IsPrivate);
            cmd.Parameters.AddWithValue("@type", channel.Type ?? "text");

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Channel
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Server_id = reader.GetInt32(reader.GetOrdinal("server_id")),
                    Name = reader["name"] as string ?? string.Empty,
                    IsPrivate = reader.GetBoolean(reader.GetOrdinal("is_private")),
                    Type = reader["type"] as string ?? "text"
                };
            }
            return null;
        }

        internal Channel UpdateChannel(Channel channel)
        {
            string sql = @"
                UPDATE channels
                SET name = @name, is_private = @is_private, type = @type
                WHERE id = @id
                RETURNING id, server_id, name, is_private, type
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", channel.Id);
            cmd.Parameters.AddWithValue("@name", channel.Name ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@is_private", channel.IsPrivate);
            cmd.Parameters.AddWithValue("@type", channel.Type ?? "text");

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Channel
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Server_id = reader.GetInt32(reader.GetOrdinal("server_id")),
                    Name = reader["name"] as string ?? string.Empty,
                    IsPrivate = reader.GetBoolean(reader.GetOrdinal("is_private")),
                    Type = reader["type"] as string ?? "text"
                };
            }
            return null;
        }
        
        internal bool DeleteChannel(int id)
        {
            string sql = "DELETE FROM channels WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }
    }
}
