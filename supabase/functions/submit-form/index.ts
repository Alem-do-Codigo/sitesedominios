import { withSupabase } from 'npm:@supabase/server@1.4.1'
import { createFormDatabase } from '../_shared/database.js'
import { EdgeError, errorResponse } from '../_shared/errors.js'
import { originsFor, submitForm } from '../_shared/form-core.js'
import { edgeFetch, jsonBody } from '../_shared/http.js'
import { assertUuid } from '../_shared/names.js'
import { clientIp, formCorsHeaders } from '../_shared/submit-http.js'

const preflightHeaders = (origin: string) => ({
  'Access-Control-Allow-Origin': origin || 'null',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
})

export default {
  fetch: edgeFetch(withSupabase<any>({ auth: 'none', cors: 'disabled' }, async (req, ctx) => {
    const origin = req.headers.get('origin') || ''
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: preflightHeaders(origin) })
    let corsHeaders = {}
    try {
      const body = await jsonBody(req)
      if (body.tooLarge) throw new EdgeError('payload_too_large', 'O pedido excede 64 KiB.', 413)
      if (body.invalid) throw new EdgeError('invalid_request', 'O pedido é inválido.')
      if (!body.value || Object.keys(body.value).some((key) => !['formId', 'values', 'honeypot'].includes(key))) throw new EdgeError('invalid_request', 'O pedido é inválido.')
      const formId = assertUuid(body.value?.formId, 'formId')
      const db = createFormDatabase(ctx.supabaseAdmin)
      const form = await db.getPublishedForm(formId)
      corsHeaders = formCorsHeaders(origin, originsFor(form?.hosting))
      const result = await submitForm({
        formId,
        data: body.value?.values,
        honeypot: body.value?.honeypot,
        origin,
        ip: clientIp(req.headers),
        salt: Deno.env.get('FORM_RATE_LIMIT_SALT'),
        byteLength: body.byteLength,
        db,
        form,
      })
      return Response.json(result, { headers: corsHeaders })
    } catch (error) {
      return errorResponse(error, corsHeaders)
    }
  })),
}
