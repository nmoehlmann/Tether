using Microsoft.AspNetCore.Identity.Data;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/account")]
    public class AccountsController : ControllerBase
    {
        AccountsService _accountsService;
        public AccountsController(AccountsService accountsService)
        {
            _accountsService = accountsService;
        }

        [HttpPut("{accountId}")]
        public ActionResult<Account> UpdateAccount(int accountId, [FromBody] Account updateData)
        {
            try
            {
                updateData.Id = accountId;
                Account updatedAccount = _accountsService.UpdateAccount(updateData, accountId);
                return Ok(updatedAccount);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPost]
        public ActionResult<Account> CreateAccount([FromBody] Account accountData)
        {
            try
            {
                Account account = _accountsService.CreateAccount(accountData);
                if (account.Id == -1)
                {
                    return BadRequest("Username already in use");
                }
                return Ok(account);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("{accountId}")]
        public ActionResult<bool> DeleteAccount(int accountId)
        {
            try
            {
                if (_accountsService.DeleteAccount(accountId))
                {
                    return Ok(true);
                }
                else
                {
                    return BadRequest("Invalid accountId for deletion");
                }

            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("{accountId}")]
        public ActionResult<Account> GetAccountById(int accountId)
        {
            try
            {
                Account account = _accountsService.GetAccountById(accountId);
                return Ok(account);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPost("authenticate")]
        public ActionResult<Account> AuthenticateAccount([FromBody] Models.LoginRequest request)
        {
            try
            {
                Account account = _accountsService.AuthenticateAccount(request.Username, request.Password);
                if (account.Id == -1)
                {
                    return Unauthorized("Invalid username or password");
                }
                return Ok(account);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }
    }
}
