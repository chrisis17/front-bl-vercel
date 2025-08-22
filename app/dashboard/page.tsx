import { Suspense } from "react"
import Dashboard from "@/components/dashboard"
import { DashboardSkeleton } from "@/components/dashboard-skeleton"
import { TableProvider } from "@/components/table-context"
import { ErrorsProvider } from "@/components/errors-context"
import { UserProvider } from "@/components/user-context"

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-8 text-gray-900 dark:text-white">Data Dashboard</h1>
        <TableProvider>
          <ErrorsProvider>
            <UserProvider>
              <Suspense fallback={<DashboardSkeleton />}>
                <Dashboard />
              </Suspense>
            </UserProvider>
          </ErrorsProvider>
        </TableProvider>
      </div>
    </main>
  )
}
