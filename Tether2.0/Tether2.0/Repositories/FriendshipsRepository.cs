using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class FriendshipsRepository
    {
        private readonly string _connStr;
        private readonly DirectMessageThreadsRepository _dmtRepo;

        public FriendshipsRepository(DirectMessageThreadsRepository dmtRepo)
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
            _dmtRepo = dmtRepo;
        }

        public Friendship CreateFriendship(Friendship friendship)
        {
            // Use a transaction to ensure both operations succeed or fail together
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var connection = dataSource.CreateConnection();
            connection.Open();
            using var transaction = connection.BeginTransaction();

            try
            {
                // First, create the friendship
                string createFriendshipSql = @"
                    INSERT INTO friendships (user_one_id, user_two_id)
                    VALUES (@user_one_id, @user_two_id)
                    RETURNING id, user_one_id, user_two_id
                ";

                using var cmd1 = new NpgsqlCommand(createFriendshipSql, connection, transaction);
                cmd1.Parameters.AddWithValue("@user_one_id", friendship.User_one_id);
                cmd1.Parameters.AddWithValue("@user_two_id", friendship.User_two_id);

                Friendship createdFriendship;
                using var reader = cmd1.ExecuteReader();
                if (reader.Read())
                {
                    createdFriendship = new Friendship
                    {
                        Id = reader.GetInt32(reader.GetOrdinal("id")),
                        User_one_id = reader.GetInt32(reader.GetOrdinal("user_one_id")),
                        User_two_id = reader.GetInt32(reader.GetOrdinal("user_two_id"))
                    };
                }
                else
                {
                    transaction.Rollback();
                    return new Friendship { Id = -1 };
                }
                reader.Close();

                // Then, delete any existing friend requests between these users (both directions)
                string deleteFriendRequestsSql = @"
                    DELETE FROM friend_requests 
                    WHERE (sender_id = @userOneId AND receiver_id = @userTwoId) 
                       OR (sender_id = @userTwoId AND receiver_id = @userOneId)
                ";

                using var cmd2 = new NpgsqlCommand(deleteFriendRequestsSql, connection, transaction);
                cmd2.Parameters.AddWithValue("@userOneId", friendship.User_one_id);
                cmd2.Parameters.AddWithValue("@userTwoId", friendship.User_two_id);
                
                int deletedCount = cmd2.ExecuteNonQuery();

                // Commit the transaction - both operations succeeded
                transaction.Commit();

                // Log the result
                Console.WriteLine($"Created friendship between users {friendship.User_one_id} and {friendship.User_two_id}, deleted {deletedCount} friend request(s)");

                return createdFriendship;
            }
            catch (Exception ex)
            {
                transaction.Rollback();
                Console.WriteLine($"Error creating friendship: {ex.Message}");
                return new Friendship { Id = -1 };
            }
        }

        public IEnumerable<Friendship> GetAllFriendships()
        {
            var friendships = new List<Friendship>();
            string sql = "SELECT id, user_one_id, user_two_id FROM friendships";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                friendships.Add(new Friendship
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    User_one_id = reader.GetInt32(reader.GetOrdinal("user_one_id")),
                    User_two_id = reader.GetInt32(reader.GetOrdinal("user_two_id"))
                });
            }
            return friendships;
        }

        public Friendship GetFriendshipById(int id)
        {
            string sql = "SELECT id, user_one_id, user_two_id FROM friendships WHERE id = @id";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Friendship
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    User_one_id = reader.GetInt32(reader.GetOrdinal("user_one_id")),
                    User_two_id = reader.GetInt32(reader.GetOrdinal("user_two_id"))
                };
            }
            return null;
        }

        public IEnumerable<FriendshipWithFriend> GetFriendshipsForUser(int userId)
        {
            var friendships = new List<FriendshipWithFriend>();
            /* This union query essentially combines two separate select results and then omits duplicates.
             * this works because there are two scenarios, either the friend is user_one_id or they are user_two_id.
             */
            string sql = @"
                SELECT 
                    f.id as friendship_id,
                    f.user_one_id as friendship_user_one_id,
                    f.user_two_id as friendship_user_two_id,
                    a.id as friend_id,
                    a.name as friend_name,
                    a.username as friend_username,
                    a.email as friend_email,
                    a.birthday as friend_birthday,
                    a.profile_picture_url as friend_profile_picture_url
                FROM friendships f
                JOIN accounts a ON f.user_two_id = a.id
                WHERE f.user_one_id = @userId

                UNION

                SELECT 
                    f.id as friendship_id,
                    f.user_one_id as friendship_user_one_id,
                    f.user_two_id as friendship_user_two_id,
                    a.id as friend_id,
                    a.name as friend_name,
                    a.username as friend_username,
                    a.email as friend_email,
                    a.birthday as friend_birthday,
                    a.profile_picture_url as friend_profile_picture_url
                FROM friendships f
                JOIN accounts a ON f.user_one_id = a.id
                WHERE f.user_two_id = @userId
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@userId", userId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                friendships.Add(new FriendshipWithFriend
                {
                    Id = reader.GetInt32(reader.GetOrdinal("friendship_id")),
                    User_one_id = reader.GetInt32(reader.GetOrdinal("friendship_user_one_id")),
                    User_two_id = reader.GetInt32(reader.GetOrdinal("friendship_user_two_id")),
                    Friend = new Account
                    {
                        Id = reader.GetInt32(reader.GetOrdinal("friend_id")),
                        Name = reader.IsDBNull(reader.GetOrdinal("friend_name")) ? null : reader.GetString(reader.GetOrdinal("friend_name")),
                        Username = reader.IsDBNull(reader.GetOrdinal("friend_username")) ? null : reader.GetString(reader.GetOrdinal("friend_username")),
                        Email = reader.IsDBNull(reader.GetOrdinal("friend_email")) ? null : reader.GetString(reader.GetOrdinal("friend_email")),
                        Birthday = reader.IsDBNull(reader.GetOrdinal("friend_birthday")) ? null : reader.GetString(reader.GetOrdinal("friend_birthday")),
                        ProfilePictureUrl = reader.IsDBNull(reader.GetOrdinal("friend_profile_picture_url")) ? null : reader.GetString(reader.GetOrdinal("friend_profile_picture_url")),
                        // Don't include password for security
                        Password = null
                    }
                });
            }
            return friendships;
        }

        public Friendship UpdateFriendship(int id, Friendship updated)
        {
            string sql = @"
                UPDATE friendships
                SET user_one_id = @user_one_id,
                    user_two_id = @user_two_id
                WHERE id = @id
                RETURNING id, user_one_id, user_two_id
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            cmd.Parameters.AddWithValue("@user_one_id", updated.User_one_id);
            cmd.Parameters.AddWithValue("@user_two_id", updated.User_two_id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Friendship
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    User_one_id = reader.GetInt32(reader.GetOrdinal("user_one_id")),
                    User_two_id = reader.GetInt32(reader.GetOrdinal("user_two_id"))
                };
            }
            return null;
        }

        public bool DeleteFriendship(int id)
        {
            string sql = "DELETE FROM friendships WHERE id = @id";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);

            int affectedRows = cmd.ExecuteNonQuery();

            // also delete directmessagethread when unfriending someone
            //_dmtRepo.DeleteThread()

            return affectedRows > 0;
        }
    }
}