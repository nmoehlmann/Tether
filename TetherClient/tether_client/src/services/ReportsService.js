import { api } from './AxiosService'

class ReportsService {
  async getUserActivityReport(serverId) {
    try {
      const response = await api.get(`api/reports/user-activity/${serverId}`)
      return response.data
    } catch (error) {
      console.error('Failed to fetch user activity report:', error)
      throw error
    }
  }
}

export const reportsService = new ReportsService()
