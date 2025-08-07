using Npgsql;
using Tether2._0.Models;

namespace Tether2._0.Repositories
{
    public class ReportsRepository
    {
        string _connStr;
        public ReportsRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        public UserActivityReport GetUserActivityReport(int serverId)
        {
            var report = new UserActivityReport();
            var userActivityData = new List<UserActivityRow>();

            // First get server info
            string serverSql = @"SELECT name FROM servers WHERE id = @serverId";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var serverCmd = dataSource.CreateCommand(serverSql);
            serverCmd.Parameters.AddWithValue("@serverId", serverId);

            using var serverReader = serverCmd.ExecuteReader();
            if (serverReader.Read())
            {
                report.ServerName = serverReader["name"] as string ?? string.Empty;
                report.ServerId = serverId;
            }
            else
            {
                throw new ArgumentException("Server not found");
            }
            serverReader.Close();

            // Get user activity data
            string userActivitySql = @"
                SELECT 
                    a.username,
                    COALESCE(msg_count.message_count, 0) as messages_sent,
                    sm.join_date
                FROM server_members sm
                JOIN accounts a ON sm.account_id = a.id
                LEFT JOIN (
                    SELECT 
                        cm.sender_id,
                        COUNT(*) as message_count
                    FROM channel_messages cm
                    JOIN channels c ON cm.channel_id = c.id
                    WHERE c.server_id = @serverId
                    GROUP BY cm.sender_id
                ) msg_count ON a.id = msg_count.sender_id
                WHERE sm.server_id = @serverId
                ORDER BY messages_sent DESC, a.username ASC";

            using var activityCmd = dataSource.CreateCommand(userActivitySql);
            activityCmd.Parameters.AddWithValue("@serverId", serverId);

            using var activityReader = activityCmd.ExecuteReader();
            while (activityReader.Read())
            {
                userActivityData.Add(new UserActivityRow
                {
                    Username = activityReader["username"] as string ?? string.Empty,
                    MessagesSent = activityReader.GetInt32(activityReader.GetOrdinal("messages_sent")),
                    JoinDate = activityReader.GetDateTime(activityReader.GetOrdinal("join_date"))
                });
            }

            report.Title = $"User Activity Report - {report.ServerName}";
            report.GeneratedAt = DateTime.UtcNow;
            report.TotalUsers = userActivityData.Count;
            report.Data = userActivityData;

            return report;
        }
    }
}
