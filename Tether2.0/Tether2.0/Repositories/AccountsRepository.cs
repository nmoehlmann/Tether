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
            string sql = @"SELECT * FROM accounts WHERE name ILIKE @searchQuery";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@searchQuery", $"%{searchQuery}%");

            using var reader = cmd.ExecuteReader();
            while (reader.Read()) // Changed from 'if' to 'while' to get all results
            {
                accounts.Add(new Account
                {
                    Id = reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty,
                    Email = reader["email"] as string ?? string.Empty,
                    Username = reader["username"] as string ?? string.Empty,
                    Birthday = reader["birthday"] as string ?? string.Empty,
                    // Don't include password in search results for security
                    Password = null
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
                    // Username already exists if count is greater than 0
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
            INSERT INTO accounts (name, email, username, password, birthday)
            VALUES (@name, @email, @username, @password, @birthday)
            RETURNING id, name, email, username, password, birthday
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(create_account_sql);
            cmd.Parameters.AddWithValue("@name", accountData.Name ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@email", accountData.Email ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@username", accountData.Username ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@password", accountData.Password ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("birthday", accountData.Birthday ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return new Account
                {
                    Id = reader.IsDBNull(reader.GetOrdinal("id")) ? -1 : reader.GetInt32(reader.GetOrdinal("id")),
                    Name = reader["name"] as string ?? string.Empty,
                    Email = reader["email"] as string ?? string.Empty,
                    Username = reader["username"] as string ?? string.Empty,
                    Birthday = reader["birthday"] as string ?? string.Empty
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
            SELECT name, email, username, birthday, password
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
                    Password = reader["password"] as string ?? string.Empty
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
            SELECT id, name, email, username, birthday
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
                    Birthday = reader["birthday"] as string ?? string.Empty
                };
            }
            else
            {
                throw new InvalidOperationException($"account not found with provided credentials");
            }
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
                birthday = @birthday
            WHERE id = @id
            RETURNING id, name, email, username, password, birthday
            ";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", updated.Id);
            cmd.Parameters.AddWithValue("@name", updated.Name ?? string.Empty);
            cmd.Parameters.AddWithValue("@email", updated.Email ?? string.Empty);
            cmd.Parameters.AddWithValue("@username", updated.Username ?? string.Empty);
            cmd.Parameters.AddWithValue("@password", updated.Password ?? string.Empty);
            cmd.Parameters.AddWithValue("@birthday", updated.Birthday ?? string.Empty);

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
                    Birthday = reader["birthday"] as string ?? string.Empty
                };
            }
            else
            {
                throw new InvalidOperationException($"Failed to update account with id {updated.Id}");
            }
        }

        // Overloaded method for ChatHub (takes List<int> directly)
        internal IEnumerable<Account> GetUsersByIds(List<int> userIds)
        {
            // first check if list is empty
            if (!userIds.Any())
            {
                return new List<Account>();
            }

            var accounts = new List<Account>();

            // Create parameter placeholders (@id0, @id1, @id2, etc.)
            var parameters = string.Join(",", userIds.Select((_, index) => $"@id{index}"));

            // Build SQL with parameter placeholders
            string sql = $@"SELECT id, name, email, username, birthday FROM accounts WHERE id IN ({parameters})";

            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);

            // Bind actual IDs to parameters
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
                    Password = null // Don't include password for security
                });
            }

            return accounts;
        }

        // Original method for controller (takes UserIdsRequest)
        internal IEnumerable<Account> GetUsersByIds(UserIdsRequest userIdRequest)
        {
            return GetUsersByIds(userIdRequest.UserIds);
        }
    }
}
