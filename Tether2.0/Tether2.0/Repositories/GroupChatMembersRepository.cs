using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class GroupChatMembersRepository
    {
        private readonly string _connStr;

        public GroupChatMembersRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        public GroupChatMember AddMember(GroupChatMember member)
        {
            string sql = @"
                INSERT INTO group_chat_members (account_id, group_chat_id)
                VALUES (@account_id, @group_chat_id)
                RETURNING id, account_id, group_chat_id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@account_id", member.User_id);
            cmd.Parameters.AddWithValue("@group_chat_id", member.Group_chat_id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new GroupChatMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    User_id = reader.GetInt32(reader.GetOrdinal("account_id")),
                    Group_chat_id = reader.GetInt32(reader.GetOrdinal("group_chat_id"))
                };
            }
            return null;
        }

        public GroupChatMember GetMemberById(int id)
        {
            string sql = "SELECT id, account_id, group_chat_id FROM group_chat_members WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new GroupChatMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    User_id = reader.GetInt32(reader.GetOrdinal("account_id")),
                    Group_chat_id = reader.GetInt32(reader.GetOrdinal("group_chat_id"))
                };
            }
            return null;
        }

        public IEnumerable<GroupChatMember> GetMembersForGroupChat(int groupChatId)
        {
            var members = new List<GroupChatMember>();
            string sql = "SELECT id, account_id, group_chat_id FROM group_chat_members WHERE group_chat_id = @group_chat_id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@group_chat_id", groupChatId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                members.Add(new GroupChatMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    User_id = reader.GetInt32(reader.GetOrdinal("account_id")),
                    Group_chat_id = reader.GetInt32(reader.GetOrdinal("group_chat_id"))
                });
            }
            return members;
        }

        public IEnumerable<GroupChatMember> GetMembershipsForUser(int userId)
        {
            var memberships = new List<GroupChatMember>();
            string sql = "SELECT id, account_id, group_chat_id FROM group_chat_members WHERE account_id = @account_id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@account_id", userId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                memberships.Add(new GroupChatMember
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    User_id = reader.GetInt32(reader.GetOrdinal("account_id")),
                    Group_chat_id = reader.GetInt32(reader.GetOrdinal("group_chat_id"))
                });
            }
            return memberships;
        }

        public bool RemoveMember(int id)
        {
            string sql = "DELETE FROM group_chat_members WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }
    }
}