using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class GroupChatsRepository
    {
        private readonly string _connStr;

        public GroupChatsRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        public GroupChat CreateGroupChat(GroupChat chat)
        {
            string sql = @"
                INSERT INTO group_chats (name)
                VALUES (@name)
                RETURNING id, name
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@name", chat.Name ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new GroupChat
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty
                };
            }
            return null;
        }

        public GroupChat GetGroupChatById(int id)
        {
            string sql = "SELECT id, name FROM group_chats WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new GroupChat
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty
                };
            }
            return null;
        }

        public IEnumerable<GroupChat> GetGroupChatsForUser(int userId)
        {
            var chats = new List<GroupChat>();
            string sql = @"
                SELECT gc.id, gc.name
                FROM group_chats gc
                JOIN group_chat_members gcm ON gc.id = gcm.group_chat_id
                WHERE gcm.account_id = @account_id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@account_id", userId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                chats.Add(new GroupChat
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty
                });
            }
            return chats;
        }

        public GroupChat UpdateGroupChat(GroupChat chat)
        {
            string sql = @"
                UPDATE group_chats
                SET name = @name
                WHERE id = @id
                RETURNING id, name
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", chat.Id);
            cmd.Parameters.AddWithValue("@name", chat.Name ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new GroupChat
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty
                };
            }
            return null;
        }

        public bool DeleteGroupChat(int id)
        {
            string sql = "DELETE FROM group_chats WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }

        internal IEnumerable<GroupChat> SearchGroupChatsByName(string searchQuery)
        {
            var groupChats = new List<GroupChat>();
            string sql = @"SELECT * FROM group_chats WHERE name ILIKE @searchQuery";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@searchQuery", searchQuery);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                groupChats.Add(new GroupChat
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty
                });
            }
            return groupChats;
        }

        internal IEnumerable<GroupChat> GetAllGroupChats()
        {
            var groupChats = new List<GroupChat>();
            string sql = @"SELECT * FROM group_chats";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                groupChats.Add(new GroupChat
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty
                });
            }
            return groupChats;
        }
    }
}