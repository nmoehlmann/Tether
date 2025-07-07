using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class FriendshipsRepository
    {
        private readonly string _connStr;

        public FriendshipsRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        public Friendship CreateFriendship(Friendship friendship)
        {
            string sql = @"
                INSERT INTO friendships (user_one_id, user_two_id)
                VALUES (@user_one_id, @user_two_id)
                RETURNING id, user_one_id, user_two_id
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@user_one_id", friendship.User_one_id);
            cmd.Parameters.AddWithValue("@user_two_id", friendship.User_two_id);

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
            return new Friendship { Id = -1 };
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

        public IEnumerable<Friendship> GetFriendshipsForUser(int userId)
        {
            var friendships = new List<Friendship>();
            string sql = @"
                SELECT id, user_one_id, user_two_id
                FROM friendships
                WHERE user_one_id = @userId OR user_two_id = @userId
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@userId", userId);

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
            return affectedRows > 0;
        }
    }
}