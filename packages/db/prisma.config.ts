import { defineConfig } from 'prisma/config'

export default defineConfig({
  migrate: {
    datasourceUrl: "postgresql://postgres:password@localhost:5432/squiggly",
  },
})