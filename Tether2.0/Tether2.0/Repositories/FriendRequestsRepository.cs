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
                INSERT INTO friend_requests (sender_id, receiver_id, status)
                VALUES (@sender_id, @receiver_id, @status)
                RETURNING id, sender_id, receiver_id, status
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@sender_id", request.Sender_id);
            cmd.Parameters.AddWithValue("@receiver_id", request.Receiver_id);
            cmd.Parameters.AddWithValue("@status", request.Status ?? "pending");

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new FriendRequest
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Sender_id = reader.GetInt32(reader.GetOrdinal("sender_id")),
                    Receiver_id = reader.GetInt32(reader.GetOrdinal("receiver_id")),
                    Status = reader.IsDBNull(reader.GetOrdinal("status")) ? null : reader.GetString(reader.GetOrdinal("status"))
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
            string sql = "SELECT id, sender_id, receiver_id, status FROM friend_requests WHERE id = @id";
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
                    Receiver_id = reader.GetInt32(reader.GetOrdinal("receiver_id")),
                    Status = reader.IsDBNull(reader.GetOrdinal("status")) ? null : reader.GetString(reader.GetOrdinal("status"))
                };
            }
            return null;
        }

        public IEnumerable<FriendRequestWithSender> GetReceivedFriendRequestsForUser(int userId)
        {
            var list = new List<FriendRequestWithSender>();
            string sql = @"
                SELECT
	                r.id as request_id,
	                r.status as request_status,
                    r.sender_id as request_sender_id,
                    r.receiver_id as request_receiver_id,
	                a.id as sender_id,
	                a.name as sender_name,
	                a.username as sender_username,
	                a.email as sender_email,
	                a.birthday as sender_birthday,
	                a.profile_picture_url as sender_profile_picture_url
                FROM friend_requests r
                JOIN accounts a ON r.sender_id = a.id
                WHERE r.receiver_id = @userId
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue(@"userId", userId);
            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                list.Add(new FriendRequestWithSender
                {
                    Id = reader.GetInt32(reader.GetOrdinal("request_id")),
                    Status = reader.IsDBNull(reader.GetOrdinal("request_status")) ? null : reader.GetString(reader.GetOrdinal("request_status")),
                    Sender_id = reader.GetInt32(reader.GetOrdinal("request_sender_id")),
                    Receiver_id = reader.GetInt32(reader.GetOrdinal("request_receiver_id")),
                    Sender = new Account
                    {
                        Id = reader.GetInt32(reader.GetOrdinal("sender_id")),
                        Name = reader.IsDBNull(reader.GetOrdinal("sender_name")) ? null : reader.GetString(reader.GetOrdinal("sender_name")),
                        Username = reader.IsDBNull(reader.GetOrdinal("sender_username")) ? null : reader.GetString(reader.GetOrdinal("sender_username")),
                        Email = reader.IsDBNull(reader.GetOrdinal("sender_email")) ? null : reader.GetString(reader.GetOrdinal("sender_email")),
                        Birthday = reader.IsDBNull(reader.GetOrdinal("sender_birthday")) ? null : reader.GetString(reader.GetOrdinal("sender_birthday")),
                        ProfilePictureUrl = reader.IsDBNull(reader.GetOrdinal("sender_profile_picture_url")) ? null : reader.GetString(reader.GetOrdinal("sender_profile_picture_url")),
                        // Don't include password for security
                        Password = null
                    }
                });
            }
            return list;
        }
        public IEnumerable<FriendRequestWithReceiver> GetSentFriendRequestsForUser(int userId)
        {
            var list = new List<FriendRequestWithReceiver>();
            string sql = @"
                SELECT
	                r.id as request_id,
	                r.status as request_status,
                    r.sender_id as request_sender_id,
                    r.receiver_id as request_receiver_id,
	                a.id as receiver_id,
	                a.name as receiver_name,
	                a.username as receiver_username,
	                a.email as receiver_email,
	                a.birthday as receiver_birthday,
	                a.profile_picture_url as receiver_profile_picture_url
                FROM friend_requests r
                JOIN accounts a ON r.receiver_id = a.id
                WHERE r.sender_id = @userId
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue(@"userId", userId);
            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                list.Add(new FriendRequestWithReceiver
                {
                    Id = reader.GetInt32(reader.GetOrdinal("request_id")),
                    Status = reader.IsDBNull(reader.GetOrdinal("request_status")) ? null : reader.GetString(reader.GetOrdinal("request_status")),
                    Sender_id = reader.GetInt32(reader.GetOrdinal("request_sender_id")),
                    Receiver_id = reader.GetInt32(reader.GetOrdinal("request_receiver_id")),
                    Receiver = new Account
                    {
                        Id = reader.GetInt32(reader.GetOrdinal("receiver_id")),
                        Name = reader.IsDBNull(reader.GetOrdinal("receiver_name")) ? null : reader.GetString(reader.GetOrdinal("receiver_name")),
                        Username = reader.IsDBNull(reader.GetOrdinal("receiver_username")) ? null : reader.GetString(reader.GetOrdinal("receiver_username")),
                        Email = reader.IsDBNull(reader.GetOrdinal("receiver_email")) ? null : reader.GetString(reader.GetOrdinal("receiver_email")),
                        Birthday = reader.IsDBNull(reader.GetOrdinal("receiver_birthday")) ? null : reader.GetString(reader.GetOrdinal("receiver_birthday")),
                        ProfilePictureUrl = reader.IsDBNull(reader.GetOrdinal("receiver_profile_picture_url")) ? null : reader.GetString(reader.GetOrdinal("receiver_profile_picture_url")),
                        // Don't include password for security
                        Password = null
                    }
                });
            }
            return list;
        }

        public IEnumerable<FriendRequest> GetFriendRequestsForUser(int userId)
        {
            var list = new List<FriendRequest>();
            string sql = @"
                SELECT id, sender_id, receiver_id, status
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
                    Receiver_id = reader.GetInt32(reader.GetOrdinal("receiver_id")),
                    Status = reader.IsDBNull(reader.GetOrdinal("status")) ? null : reader.GetString(reader.GetOrdinal("status"))
                });
            }
            return list;
        }
    }
}