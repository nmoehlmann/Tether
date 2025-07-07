using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class FriendRequestsRepository
    {
        private readonly string _connStr;

        public FriendRequestsRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        public FriendRequest CreateFriendRequest(FriendRequest request)
        {
            string sql = @"
                INSERT INTO friend_requests (sender_id, receiver_id)
                VALUES (@sender_id, @receiver_id)
                RETURNING id, sender_id, receiver_id
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@sender_id", request.Sender_id);
            cmd.Parameters.AddWithValue("@receiver_id", request.Receiver_id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new FriendRequest
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Sender_id = reader.GetInt32(reader.GetOrdinal("sender_id")),
                    Receiver_id = reader.GetInt32(reader.GetOrdinal("receiver_id"))
                };
            }
            return null;
        }

        public bool DeleteFriendRequest(int id)
        {
            string sql = "DELETE FROM friend_requests WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }

        public FriendRequest GetFriendRequestById(int id)
        {
            string sql = "SELECT id, sender_id, receiver_id FROM friend_requests WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new FriendRequest
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Sender_id = reader.GetInt32(reader.GetOrdinal("sender_id")),
                    Receiver_id = reader.GetInt32(reader.GetOrdinal("receiver_id"))
                };
            }
            return null;
        }

        public IEnumerable<FriendRequest> GetFriendRequestsForUser(int userId)
        {
            var list = new List<FriendRequest>();
            string sql = @"
                SELECT id, sender_id, receiver_id
                FROM friend_requests
                WHERE sender_id = @userId OR receiver_id = @userId
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@userId", userId);
            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                list.Add(new FriendRequest
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Sender_id = reader.GetInt32(reader.GetOrdinal("sender_id")),
                    Receiver_id = reader.GetInt32(reader.GetOrdinal("receiver_id"))
                });
            }
            return list;
        }
    }
}