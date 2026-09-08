import { withSupabase } from 'npm:@supabase/server@1.4.1'
import { CloudflareClient } from '../_shared/cloudflare.js'
import { EdgeError, errorResponse } from '../_shared/errors.js'
import { edgeFetch, jsonBody } from '../_shared/http.js'
import { configureProjectDomain } from '../_shared/domain.js'

export default {
  fetch: edgeFetch(withSupabase<any>({ auth: 'user' }, async (req, ctx) => {
    try {
      const body = await jsonBody(req)
      if (body.invalid || body.tooLarge) throw new EdgeError('invalid_request', 'O pedido é inválido.')
      const cloudflare = new CloudflareClient({ accountId: Deno.env.get('CLOUDFLARE_ACCOUNT_ID'), apiToken: Deno.env.get('CLOUDFLARE_API_TOKEN') })
      return Response.json(await configureProjectDomain({ projectId: body.value?.projectId, domain: body.value?.domain, claims: ctx.userClaims, client: ctx.supabaseAdmin, cloudflare }))
    } catch (error) {
      return errorResponse(error)
    }
  })),
}
