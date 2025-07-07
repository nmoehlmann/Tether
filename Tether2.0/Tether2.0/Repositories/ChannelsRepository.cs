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
                SELECT ch.id, ch.server_id, ch.name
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
                    Server_id = reader.GetInt32(reader.GetOrdinal("server_id"))
                });
            }
            return channels;
        }

        internal Channel CreateChannel(Channel channel)
        {
            string sql = @"
                INSERT INTO channels (server_id, name, is_private)
                VALUES (@server_id, @name, @is_private)
                RETURNING id, server_id, name, is_private
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@server_id", channel.Server_id);
            cmd.Parameters.AddWithValue("@name", channel.Name ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@is_private", channel.IsPrivate);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Channel
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Server_id = reader.GetInt32(reader.GetOrdinal("server_id")),
                    Name = reader["name"] as string ?? string.Empty,
                    IsPrivate = reader.GetBoolean(reader.GetOrdinal("is_private"))
                };
            }
            return null;
        }

        internal Channel UpdateChannel(Channel channel)
        {
            string sql = @"
                UPDATE channels
                SET name = @name, is_private = @is_private
                WHERE id = @id
                RETURNING id, server_id, name, is_private
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", channel.Id);
            cmd.Parameters.AddWithValue("@name", channel.Name ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@is_private", channel.IsPrivate);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Channel
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Server_id = reader.GetInt32(reader.GetOrdinal("server_id")),
                    Name = reader["name"] as string ?? string.Empty,
                    IsPrivate = reader.GetBoolean(reader.GetOrdinal("is_private"))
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
