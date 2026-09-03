import { withSupabase } from 'npm:@supabase/server@1.4.1'
import { errorResponse } from '../_shared/errors.js'
import { publishProject } from '../_shared/publish-core.js'
import { publicationDependencies } from '../_shared/publication.js'
import { edgeFetch } from '../_shared/http.js'
import { dueProjectIds } from '../_shared/scheduled.js'

export default {
  fetch: edgeFetch(withSupabase<any>({ auth: 'secret:cron' }, async (_req, ctx) => {
    try {
      const now = new Date().toISOString()
      const { data: posts, error } = await ctx.supabaseAdmin.from('posts').select('project_id,status,published_at').in('status', ['scheduled', 'published']).lte('published_at', now)
      if (error) throw error
      const ids = [...new Set((posts || []).map((post) => post.project_id))]
      if (!ids.length) return Response.json({ published: 0, existing: 0, ignored: 0, failed: 0 })
      const { data: projects, error: projectError } = await ctx.supabaseAdmin.from('projects').select('id,published_at').in('id', ids)
      if (projectError) throw projectError
      const dueIds = new Set(dueProjectIds(posts || [], projects || [], new Date(now)))
      const due = (projects || []).filter((project) => dueIds.has(project.id))

      // ponytail: synchronous Edge publication is capped at three; add Queue only with real retry/concurrency needs, and a Worker only if measured CPU exceeds Edge limits.
      const results = await mapConcurrent(due, 3, (project: { id: string }) => publishProject({ projectId: project.id, trigger: 'scheduled', deps: publicationDependencies(ctx, { system: true }) }))
      const counts = { published: 0, existing: 0, ignored: 0, failed: 0 }
      for (const result of results) {
        if (result.status === 'rejected') counts.failed += 1
        else if (result.value.status === 'success') counts.published += 1
        else if (result.value.status === 'existing') counts.existing += 1
        else if (result.value.status === 'ignored') counts.ignored += 1
        else counts.failed += 1
      }
      return Response.json(counts)
    } catch (error) {
      return errorResponse(error)
    }
  })),
}

async function mapConcurrent<T, R>(items: T[], concurrency: number, operation: (item: T) => Promise<R>): Promise<PromiseSettledResult<R>[]> {
  const results = /** @type {PromiseSettledResult<R>[]} */ (new Array(items.length))
  let next = 0
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const index = next++
      try { results[index] = { status: 'fulfilled', value: await operation(items[index]) } }
      catch (reason) { results[index] = { status: 'rejected', reason } }
    }
  }))
  return results
}
