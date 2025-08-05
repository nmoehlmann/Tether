using Tether2._0.Models; // Uses models from original app
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class AccountsService
    {
        readonly AccountsRepository _repo;

        public AccountsService(AccountsRepository repo)
        {
            _repo = repo;
        }

        internal IEnumerable<Account> SearchAccountsByName(string searchQuery)
        {
            return _repo.SearchAccountsByName(searchQuery);
        }
        
        internal Account CreateAccount(Account accountData)
        {
            Account account = _repo.CreateAccount(accountData);
            if (account.Id == -1) throw new Exception("Username already in use");
            return account;
        }

        public Account GetAccountById(int accountId)
        {
            Account account = _repo.GetAccountById(accountId);
            if (account.Id == -1) throw new Exception("Invalid Id");
            return account;
        }

        internal Account AuthenticateAccount(string username, string password)
        {
            Account account = _repo.AuthenticateAccount(username, password);
            if (account.Id == -1) throw new Exception("Invalid username or password");
            return account;
        }

        internal bool DeleteAccount(int accountId)
        {
            bool accountDeleted = _repo.DeleteAccount(accountId);
            if (!accountDeleted) return false;
            return true;
        }

        internal Account UpdateAccount(Account updateData, int accountId)
        {
            Account original = GetAccountById(accountId);
            original.Name = updateData.Name != null ? updateData.Name : original.Name;
            original.Email = updateData.Email != null ? updateData.Email : original.Email;
            original.Username = updateData.Username != null ? updateData.Username : original.Username;
            original.Birthday = updateData.Birthday != null ? updateData.Birthday : original.Birthday;
            original.Password = updateData.Password != null ? updateData.Password : original.Password;
            original.ProfilePictureUrl = updateData.ProfilePictureUrl != null ? updateData.ProfilePictureUrl : original.ProfilePictureUrl;

            _repo.UpdateAccount(original);
            return original;
        }

        public async Task<bool> UpdateProfilePictureAsync(int userId, string profilePictureUrl)
        {
            return await _repo.UpdateProfilePictureAsync(userId, profilePictureUrl);
        }

        // Overloaded method for ChatHub compatibility
        internal IEnumerable<Account> GetUsersByIds(List<int> userIdList)
        {
            return _repo.GetUsersByIds(userIdList);
        }

        // Original method for controller
        internal IEnumerable<Account> GetUsersByIds(UserIdsRequest request)
        {
            return _repo.GetUsersByIds(request.UserIds);
        }
    }
}
