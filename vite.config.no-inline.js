import baseConfig from './vite.config.js'

export default async function noInlineConfig(env) {
  const config = typeof baseConfig === 'function' ? await baseConfig(env) : await baseConfig
  const plugins = (config.plugins || []).filter((plugin) => plugin?.name !== 'inline-static-html-assets')
  return {
    ...config,
    plugins,
    build: {
      ...(config.build || {}),
      cssCodeSplit: true,
    },
  }
}
