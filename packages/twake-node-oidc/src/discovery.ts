import * as client from 'openid-client'

// The backend's own client on the SSO.
export interface ClientOptions {
  issuer: URL
  clientId: string
  clientSecret: string
}

// openid-client URL-encodes Basic credentials (RFC 6749 2.3.1), and LemonLDAP
// before 2.23 does not decode them: "-" would arrive as "%2D". Raw ones work on
// every version as long as the id and secret hold no "%" or ":".
function rawClientSecretBasic(clientSecret: string): client.ClientAuth {
  return (_server, { client_id }, _body, headers) => {
    headers.set(
      'authorization',
      `Basic ${btoa(`${client_id}:${clientSecret}`)}`
    )
  }
}

export function discover(
  options: ClientOptions
): Promise<client.Configuration> {
  return client.discovery(
    options.issuer,
    options.clientId,
    undefined,
    rawClientSecretBasic(options.clientSecret),
    {
      timeout: 5,
      // A local stack's LemonLDAP only speaks plain HTTP.
      execute:
        options.issuer.protocol === 'http:'
          ? [client.allowInsecureRequests]
          : []
    }
  )
}
