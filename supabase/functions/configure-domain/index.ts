import { withSupabase } from 'npm:@supabase/server@1.4.1'
import { assertAdmin } from '../_shared/auth.js'
import { CloudflareClient } from '../_shared/cloudflare.js'
import { EdgeError, errorResponse } from '../_shared/errors.js'
import { edgeFetch, jsonBody } from '../_shared/http.js'
import { assertUuid, cloudflareProjectName, normalizeDomain } from '../_shared/names.js'
import { hostingWriteError, markHostingError } from '../_shared/domain.js'

export default {
  fetch: edgeFetch(withSupabase<any>({ auth: 'user' }, async (req, ctx) => {
    let projectId
    let pendingPersisted = false
    try {
      assertAdmin(ctx.userClaims)
      const body = await jsonBody(req)
      if (body.invalid || body.tooLarge) throw new EdgeError('invalid_request', 'O pedido é inválido.')
      projectId = assertUuid(body.value?.projectId, 'projectId')
      const domain = normalizeDomain(body.value?.domain)
      const { data: project } = await ctx.supabaseAdmin.from('projects').select('id').eq('id', projectId).maybeSingle()
      if (!project) throw new EdgeError('project_not_found', 'O projecto não existe.', 404)

      const name = cloudflareProjectName(projectId)
      const { error: pendingError } = await ctx.supabaseAdmin.from('project_hosting').upsert({ project_id: projectId, cloudflare_project_name: name, domain, status: 'pending_dns', last_error: null })
      if (pendingError) throw hostingWriteError(pendingError)
      pendingPersisted = true
      const cloudflare = new CloudflareClient({ accountId: Deno.env.get('CLOUDFLARE_ACCOUNT_ID'), apiToken: Deno.env.get('CLOUDFLARE_API_TOKEN') })
      const pagesProject = await cloudflare.ensureProject(name)
      const zone = await cloudflare.ensureZone(domain)
      const apexDomain = await cloudflare.addDomain(name, domain)
      const wwwDomain = await cloudflare.addDomain(name, `www.${domain}`)
      const pagesUrl = pagesProject.subdomain?.startsWith('http') ? pagesProject.subdomain : `https://${pagesProject.subdomain || `${name}.pages.dev`}`
      const nameservers = zone?.name_servers || []
      const status = zone?.status === 'active' && apexDomain?.status === 'active' && wwwDomain?.status === 'active' ? 'active' : 'pending_dns'
      const { error } = await ctx.supabaseAdmin.from('project_hosting').upsert({ project_id: projectId, cloudflare_project_name: name, domain, zone_id: zone?.id || null, pages_url: pagesUrl, nameservers, status, last_error: null })
      if (error) throw hostingWriteError(error)
      return Response.json({ projectId, domain, status, nameservers, pagesUrl })
    } catch (error) {
      await markHostingError(ctx.supabaseAdmin, projectId, pendingPersisted)
      return errorResponse(error)
    }
  })),
}
