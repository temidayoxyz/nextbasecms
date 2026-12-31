export const timestamp = (label: string) => {
  if (!process.env.NEXTBASE_TIME) {
    process.env.NEXTBASE_TIME = String(new Date().getTime())
  }
  const now = new Date()
  console.log(`[${now.getTime() - Number(process.env.NEXTBASE_TIME)}ms] ${label}`)
}
