import {defineCliConfig} from 'sanity/cli'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'z2dg2wz0'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

export default defineCliConfig({
  api: {
    projectId,
    dataset,
  },
  studioHost: 'reborniema',
  deployment: {
    appId: 'qhkj9jpm2q32t951ma860wd9',
    autoUpdates: false,
  },
})
