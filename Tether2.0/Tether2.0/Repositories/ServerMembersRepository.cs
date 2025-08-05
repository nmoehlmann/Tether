using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class ServerMembersRepository
    {
        private readonly string _connStr;
        private readonly ServersRepository _serversRepo;

        public ServerMembersRepository(ServersRepository serversRepo)
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
            _serversRepo = serversRepo;
        }

        public ServerMember AddMember(ServerMember member)
        {
            string sql = @"
                INSERT INTO server_members (server_id, account_id, is_admin, is_moderator)
                VALUES (@server_id, @account_id, @is_admin, @is_moderator)
                RETURNING id, server_id, account_id, is_admin, is_moderator
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@server_id", member.ServerId);
            cmd.Parameters.AddWithValue("@account_id", member.UserId);
            cmd.Parameters.AddWithValue("@is_admin", member.IsAdmin);
            cmd.Parameters.AddWithValue("@is_moderator", member.IsModerator);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new ServerMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    ServerId = reader.GetInt32(reader.GetOrdinal("server_id")),
                    UserId = reader.GetInt32(reader.GetOrdinal("account_id")),
                    IsAdmin = reader.GetBoolean(reader.GetOrdinal("is_admin")),
                    IsModerator = reader.GetBoolean(reader.GetOrdinal("is_moderator"))
                };
            }
            return null;
        }

        public ServerMember GetMemberById(int id)
        {
            string sql = "SELECT id, server_id, account_id, is_admin, is_moderator FROM server_members WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new ServerMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    ServerId = reader.GetInt32(reader.GetOrdinal("server_id")),
                    UserId = reader.GetInt32(reader.GetOrdinal("account_id")),
                    IsAdmin = reader.GetBoolean(reader.GetOrdinal("is_admin")),
                    IsModerator = reader.GetBoolean(reader.GetOrdinal("is_moderator"))
                };
            }
            return null;
        }

        public IEnumerable<ServerMember> GetMembersForServer(int serverId)
        {
            var members = new List<ServerMember>();
            string sql = "SELECT id, server_id, account_id, is_admin, is_moderator FROM server_members WHERE server_id = @server_id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@server_id", serverId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                members.Add(new ServerMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    ServerId = reader.GetInt32(reader.GetOrdinal("server_id")),
                    UserId = reader.GetInt32(reader.GetOrdinal("account_id")),
                    IsAdmin = reader.GetBoolean(reader.GetOrdinal("is_admin")),
                    IsModerator = reader.GetBoolean(reader.GetOrdinal("is_moderator"))
                });
            }
            return members;
        }

        public IEnumerable<ServerMember> GetMembershipsForAccount(int accountId)
        {
            var memberships = new List<ServerMember>();
            string sql = "SELECT id, server_id, account_id, is_admin, is_moderator FROM server_members WHERE account_id = @account_id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@account_id", accountId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                memberships.Add(new ServerMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    ServerId = reader.GetInt32(reader.GetOrdinal("server_id")),
                    UserId = reader.GetInt32(reader.GetOrdinal("account_id")),
                    IsAdmin = reader.GetBoolean(reader.GetOrdinal("is_admin")),
                    IsModerator = reader.GetBoolean(reader.GetOrdinal("is_moderator"))
                });
            }
            return memberships;
        }

        public ServerMember UpdateMember(ServerMember update)
        {
            string sql = @"
                UPDATE server_members
                SET is_admin = @is_admin, is_moderator = @is_moderator
                WHERE id = @id
                RETURNING id, server_id, account_id, is_admin, is_moderator
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", update.Id);
            cmd.Parameters.AddWithValue("@is_admin", update.IsAdmin);
            cmd.Parameters.AddWithValue("@is_moderator", update.IsModerator);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new ServerMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    ServerId = reader.GetInt32(reader.GetOrdinal("server_id")),
                    UserId = reader.GetInt32(reader.GetOrdinal("account_id")),
                    IsAdmin = reader.GetBoolean(reader.GetOrdinal("is_admin")),
                    IsModerator = reader.GetBoolean(reader.GetOrdinal("is_moderator"))
                };
            }
            return null;
        }

        private bool ServerStillActive(int serverId)
        {
            string sql = "SELECT COUNT(*) FROM server_members WHERE server_id = @serverId";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@serverId", serverId);
            var count = cmd.ExecuteScalar();
            return Convert.ToInt32(count) > 0;
        }

        public bool RemoveMember(int id)
        {
            string sql = "DELETE FROM server_members WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }

        public bool RemoveMember(int serverId, int userId)
        {
            string sql = "DELETE FROM server_members WHERE server_id = @serverId AND account_id = @userId";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@serverId", serverId);
            cmd.Parameters.AddWithValue("@userId", userId);
            int affected = cmd.ExecuteNonQuery();

            // delete server if no more members
            bool serverActive = ServerStillActive(serverId);
            if (!serverActive)
            {
                _serversRepo.DeleteServer(serverId);
            }

            return affected > 0;
        }

        internal ServerMember GetMember(int serverId, int userId)
        {
            string sql = @"
                SELECT id, account_id, server_id, is_admin, is_moderator 
                FROM server_members 
                WHERE server_id = @server_id AND account_id = @user_id";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@server_id", serverId);
            cmd.Parameters.AddWithValue("@user_id", userId);

            using var reader = cmd.ExecuteReader();

            if (reader.Read())
            {
                return new ServerMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    UserId = reader.GetInt32(reader.GetOrdinal("account_id")),
                    ServerId = reader.GetInt32(reader.GetOrdinal("server_id")),
                    IsAdmin = reader.GetBoolean(reader.GetOrdinal("is_admin")),
                    IsModerator = reader.GetBoolean(reader.GetOrdinal("is_moderator"))
                };
            }
            return null;
        }
    }
}