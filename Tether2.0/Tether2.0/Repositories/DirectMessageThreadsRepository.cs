using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class DirectMessageThreadsRepository
    {
        private readonly string _connStr;

        public DirectMessageThreadsRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        public DirectMessageThread CreateThread(DirectMessageThread thread)
        {
            string sql = @"
                INSERT INTO direct_message_threads (user_one_id, user_two_id)
                VALUES (@user_one_id, @user_two_id)
                RETURNING id, user_one_id, user_two_id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@user_one_id", thread.UserOneId);
            cmd.Parameters.AddWithValue("@user_two_id", thread.UserTwoId);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new DirectMessageThread
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    UserOneId = reader.GetInt32(reader.GetOrdinal("user_one_id")),
                    UserTwoId = reader.GetInt32(reader.GetOrdinal("user_two_id")),
                };
            }
            return null;
        }

        public DirectMessageThread GetThreadById(int id)
        {
            string sql = "SELECT id, user_one_id, user_two_id FROM direct_message_threads WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new DirectMessageThread
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    UserOneId = reader.GetInt32(reader.GetOrdinal("user_one_id")),
                    UserTwoId = reader.GetInt32(reader.GetOrdinal("user_two_id")),
                };
            }
            return null;
        }

        public IEnumerable<DirectMessageThreadWithParticipant> GetThreadsForUser(int userId)
        {
            var threads = new List<DirectMessageThreadWithParticipant>();
            string sql = @"
                SELECT 
                    dm.id, 
                    dm.user_one_id, 
                    dm.user_two_id,
                    a.id as other_id,
                    a.name as other_name,
                    a.username as other_username,
                    a.email as other_email,
                    a.birthday as other_birthday
                FROM direct_message_threads dm
                JOIN accounts a ON (
                    (dm.user_one_id = @userId AND dm.user_two_id = a.id) OR
                    (dm.user_two_id = @userId AND dm.user_one_id = a.id)
                )
                WHERE dm.user_one_id = @userId OR dm.user_two_id = @userId
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@userId", userId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                threads.Add(new DirectMessageThreadWithParticipant
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    UserOneId = reader.GetInt32(reader.GetOrdinal("user_one_id")),
                    UserTwoId = reader.GetInt32(reader.GetOrdinal("user_two_id")),
                    OtherParticipant = new Account
                    {
                        Id = reader.GetInt32(reader.GetOrdinal("other_id")),
                        Name = reader.IsDBNull(reader.GetOrdinal("other_name")) ? null : reader.GetString(reader.GetOrdinal("other_name")),
                        Username = reader.IsDBNull(reader.GetOrdinal("other_username")) ? null : reader.GetString(reader.GetOrdinal("other_username")),
                        Email = reader.IsDBNull(reader.GetOrdinal("other_email")) ? null : reader.GetString(reader.GetOrdinal("other_email")),
                        Birthday = reader.IsDBNull(reader.GetOrdinal("other_birthday")) ? null : reader.GetString(reader.GetOrdinal("other_birthday")),
                        // doesnt include password for security. setting this explicitly to make sure
                        Password = null
                    }
                });
            }
            return threads;
        }

        public bool DeleteThread(int id)
        {
            string sql = "DELETE FROM direct_message_threads WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }
    }
}