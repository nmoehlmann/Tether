using Tether2._0.Models;
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class ReportsService
    {
        readonly ReportsRepository _repo;

        public ReportsService(ReportsRepository repo)
        {
            _repo = repo;
        }

        public UserActivityReport GetUserActivityReport(int serverId)
        {
            try
            {
                return _repo.GetUserActivityReport(serverId);
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine($"Error in ReportsService.GetUserActivityReport: {ex.Message}");
                throw;
            }
        }
    }
}
