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

        public IEnumerable<DirectMessageThread> GetThreadsForUser(int userId)
        {
            var threads = new List<DirectMessageThread>();
            string sql = @"
                SELECT id, user_one_id, user_two_id
                FROM direct_message_threads
                WHERE user_one_id = @user_id OR user_two_id = @user_id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@user_id", userId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                threads.Add(new DirectMessageThread
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    UserOneId = reader.GetInt32(reader.GetOrdinal("user_one_id")),
                    UserTwoId = reader.GetInt32(reader.GetOrdinal("user_two_id")),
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