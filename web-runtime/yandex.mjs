// Optional adapter for a separate licensed deployment. Not bundled in the importer.
// The platform host owns SDK loading, initialization and all policy decisions.
export function bindPlatform(sdk, game) {
  const pause = () => game.pause()
  const resume = () => game.resume()
  sdk.on?.('game_api_pause', pause)
  sdk.on?.('game_api_resume', resume)
  return {
    ready: () => sdk.features?.LoadingAPI?.ready(),
    start: () => sdk.features?.GameplayAPI?.start(),
    stop: () => sdk.features?.GameplayAPI?.stop(),
    dispose() {
      sdk.off?.('game_api_pause', pause)
      sdk.off?.('game_api_resume', resume)
    },
  }
}
