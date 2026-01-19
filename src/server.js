const app = require('./app')
const env = require('./config/env')
const { connectDB } = require('./config/db')

async function start() {
  await connectDB()
  const server = app.listen(env.PORT, () => {
    console.log(`EventHub API running on port ${env.PORT}`)
  })

  const shutdown = async () => {
    server.close(() => process.exit(0))
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

start().catch(e => {
  console.error(e)
  process.exit(1)
})
