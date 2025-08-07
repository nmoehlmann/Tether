using Microsoft.AspNetCore.Mvc;
using Tether2._0.Models;
using Tether2._0.Services;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/reports")]
    public class ReportsController : ControllerBase
    {
        private readonly ReportsService _reportsService;

        public ReportsController(ReportsService reportsService)
        {
            _reportsService = reportsService;
        }

        [HttpGet("user-activity/{serverId}")]
        public ActionResult<UserActivityReport> GetUserActivityReport(int serverId)
        {
            try
            {
                var report = _reportsService.GetUserActivityReport(serverId);
                return Ok(report);
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine($"Error in ReportsController: {ex.Message}");
                return StatusCode(500, "Failed to generate report");
            }
        }
    }
}
