import {defineCliConfig} from 'sanity/cli'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'z2dg2wz0'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

export default defineCliConfig({
  api: {
    projectId,
    dataset,
  },
  studioHost: 'rebornslz',
  deployment: {
    appId: 'f4c6t5diwvhk8wscds0hkpah',
    autoUpdates: false,
  },
})
