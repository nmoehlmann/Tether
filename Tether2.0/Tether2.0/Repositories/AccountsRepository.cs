using Npgsql;
using System.Security.Cryptography;
using Tether2._0.Models;

namespace Tether2._0.Repositories
{
    public class AccountsRepository
    {
        string _connStr;
        public AccountsRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        public IEnumerable<Account> SearchAccountsByName(string searchQuery)
        {
            var accounts = new List<Account>();
            string sql = @"SELECT id, name, email, username, birthday, profile_picture_url FROM accounts WHERE name ILIKE @searchQuery";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@searchQuery", $"%{searchQuery}%");

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                accounts.Add(new Account
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty,
                    Email = reader["email"] as string ?? string.Empty,
                    Username = reader["username"] as string ?? string.Empty,
                    Birthday = reader["birthday"] as string ?? string.Empty,
                    ProfilePictureUrl = reader["profile_picture_url"] as string,
                    Password = null // Don't include password in search results for security
                });
            }
            return accounts;
        }

        public bool UserExists(string username)
        {
            string validate_username_sql = @"
            SELECT COUNT(username) FROM accounts WHERE username = @username
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(validate_username_sql);
            cmd.Parameters.AddWithValue("@username", username);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                int count = reader.GetInt32(0);
                if (count > 0)
                {
                    return true;
                }
            }
            return false;
        }

        public Account CreateAccount(Account accountData)
        {
            bool userExists = UserExists(accountData.Username);
            if (userExists)
            {
                throw new InvalidOperationException("Username already exists");
            }

            string create_account_sql = @"
            INSERT INTO accounts (name, email, username, password, birthday, profile_picture_url)
            VALUES (@name, @email, @username, @password, @birthday, @profilePictureUrl)
            RETURNING id, name, email, username, birthday, profile_picture_url
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(create_account_sql);
            cmd.Parameters.AddWithValue("@name", accountData.Name ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@email", accountData.Email ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@username", accountData.Username ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@password", accountData.Password ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("birthday", accountData.Birthday ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@profilePictureUrl", accountData.ProfilePictureUrl ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Account
                {
                    Id = reader.IsDBNull(reader.GetOrdinal("id")) ? -1 : reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty,
                    Email = reader["email"] as string ?? string.Empty,
                    Username = reader["username"] as string ?? string.Empty,
                    Birthday = reader["birthday"] as string ?? string.Empty,
                    ProfilePictureUrl = reader["profile_picture_url"] as string
                };
            }
            else
            {
                throw new InvalidOperationException($"Failed to create account");
            }
        }

        public Account GetAccountById(int accountId)
        {
            string sql = @"
            SELECT id, name, email, username, birthday, password, profile_picture_url
            FROM accounts
            WHERE id = @accountId
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@accountId", accountId);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Account
                {
                    Id = accountId,
                    Name = reader["name"] as string ?? string.Empty,
                    Email = reader["email"] as string ?? string.Empty,
                    Username = reader["username"] as string ?? string.Empty,
                    Birthday = reader["birthday"] as string ?? string.Empty,
                    Password = reader["password"] as string ?? string.Empty,
                    ProfilePictureUrl = reader["profile_picture_url"] as string
                };
            }
            else
            {
                throw new InvalidOperationException($"Account with id {accountId} not found");
            }
        }

        public Account AuthenticateAccount(string username, string password)
        {
            string sql = @"
            SELECT id, name, email, username, birthday, profile_picture_url
            FROM accounts
            WHERE username = @username AND password = @password
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@username", username);
            cmd.Parameters.AddWithValue("@password", password);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Account
                {
                    Id = reader.IsDBNull(reader.GetOrdinal("id")) ? -1 : reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty,
                    Email = reader["email"] as string ?? string.Empty,
                    Username = username,
                    Birthday = reader["birthday"] as string ?? string.Empty,
                    ProfilePictureUrl = reader["profile_picture_url"] as string
                };
            }
            else
            {
                throw new InvalidOperationException($"account not found with provided credentials");
            }
        }

        public async Task<bool> UpdateProfilePictureAsync(int userId, string profilePictureUrl)
        {
            string sql = @"
            UPDATE accounts 
            SET profile_picture_url = @profilePictureUrl 
            WHERE id = @userId
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@userId", userId);
            cmd.Parameters.AddWithValue("@profilePictureUrl", profilePictureUrl ?? (object)DBNull.Value);

            int affectedRows = await cmd.ExecuteNonQueryAsync();
            return affectedRows > 0;
        }

        internal bool DeleteAccount(int accountId)
        {
            string sql = @"
            DELETE FROM accounts
            WHERE id = @accountId
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@accountId", accountId);

            int affectedRows = cmd.ExecuteNonQuery();
            return affectedRows > 0;
        }

        internal Account UpdateAccount(Account updated)
        {
            string sql = @"
            UPDATE accounts
            SET name = @name,
                email = @email,
                username = @username,
                password = @password,
                birthday = @birthday,
                profile_picture_url = @profilePictureUrl
            WHERE id = @id
            RETURNING id, name, email, username, password, birthday, profile_picture_url
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", updated.Id);
            cmd.Parameters.AddWithValue("@name", updated.Name ?? string.Empty);
            cmd.Parameters.AddWithValue("@email", updated.Email ?? string.Empty);
            cmd.Parameters.AddWithValue("@username", updated.Username ?? string.Empty);
            cmd.Parameters.AddWithValue("@password", updated.Password ?? string.Empty);
            cmd.Parameters.AddWithValue("@birthday", updated.Birthday ?? string.Empty);
            cmd.Parameters.AddWithValue("@profilePictureUrl", updated.ProfilePictureUrl ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Account
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty,
                    Email = reader["email"] as string ?? string.Empty,
                    Username = reader["username"] as string ?? string.Empty,
                    Password = reader["password"] as string ?? string.Empty,
                    Birthday = reader["birthday"] as string ?? string.Empty,
                    ProfilePictureUrl = reader["profile_picture_url"] as string
                };
            }
            else
            {
                throw new InvalidOperationException($"Failed to update account with id {updated.Id}");
            }
        }

        internal IEnumerable<Account> GetUsersByIds(List<int> userIds)
        {
            if (!userIds.Any())
            {
                return new List<Account>();
            }

            var accounts = new List<Account>();
            var parameters = string.Join(",", userIds.Select((_, index) => $"@id{index}"));
            string sql = $@"SELECT id, name, email, username, birthday, profile_picture_url FROM accounts WHERE id IN ({parameters})";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);

            for (int i = 0; i < userIds.Count; i++)
            {
                cmd.Parameters.AddWithValue($"@id{i}", userIds[i]);
            }

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                accounts.Add(new Account
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty,
                    Email = reader["email"] as string ?? string.Empty,
                    Username = reader["username"] as string ?? string.Empty,
                    Birthday = reader["birthday"] as string ?? string.Empty,
                    ProfilePictureUrl = reader["profile_picture_url"] as string,
                    Password = null // Don't include password for security
                });
            }

            return accounts;
        }

        internal IEnumerable<Account> GetUsersByIds(UserIdsRequest userIdRequest)
        {
            return GetUsersByIds(userIdRequest.UserIds);
        }
    }
}
