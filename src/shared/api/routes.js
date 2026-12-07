const apiPrefix = '/api/v1'

const apiRoutes = {
  login: () => `${apiPrefix}/login`,
  signup: () => `${apiPrefix}/signup`,
  channels: () => `${apiPrefix}/channels`,
  channel: (id) => `${apiPrefix}/channels/${encodeURIComponent(id)}`,
  messages: () => `${apiPrefix}/messages`,
}

export default apiRoutes
