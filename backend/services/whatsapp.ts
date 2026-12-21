interface EnquiryNotification {
  name: string
  email: string
  phone: string
  service: string
  message: string
}

interface WhatsAppConfig {
  accessToken: string
  phoneNumberId: string
  recipientPhone: string
  graphApiVersion: string
  templateName: string
  templateLanguage: string
}

type NotificationResult =
  | { sent: true }
  | { sent: false; missingVariables: string[] }

function readConfig(): { config: WhatsAppConfig } | { missingVariables: string[] } {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim()
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  const recipientPhone = process.env.WHATSAPP_RECIPIENT_PHONE?.replace(/\D/g, '')
  const graphApiVersion = process.env.WHATSAPP_GRAPH_API_VERSION?.trim()
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim()
  const templateLanguage = process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim()
  const values = {
    WHATSAPP_ACCESS_TOKEN: accessToken,
    WHATSAPP_PHONE_NUMBER_ID: phoneNumberId,
    WHATSAPP_RECIPIENT_PHONE: recipientPhone,
    WHATSAPP_GRAPH_API_VERSION: graphApiVersion,
    WHATSAPP_TEMPLATE_NAME: templateName,
    WHATSAPP_TEMPLATE_LANGUAGE: templateLanguage,
  }
  const missingVariables = Object.entries(values)
    .filter(([, value]) => !value)
    .map(([name]) => name)

  if (
    !accessToken ||
    !phoneNumberId ||
    !recipientPhone ||
    !graphApiVersion ||
    !templateName ||
    !templateLanguage
  ) {
    return { missingVariables }
  }
  if (!/^v\d+\.\d+$/.test(graphApiVersion)) {
    throw new Error('WHATSAPP_GRAPH_API_VERSION must use the format vNN.N.')
  }
  if (!/^\d+$/.test(phoneNumberId)) {
    throw new Error('WHATSAPP_PHONE_NUMBER_ID must contain only digits.')
  }
  if (!/^\d{8,15}$/.test(recipientPhone)) {
    throw new Error('WHATSAPP_RECIPIENT_PHONE must include the country code and contain 8–15 digits.')
  }

  return {
    config: {
      accessToken,
      phoneNumberId,
      recipientPhone,
      graphApiVersion,
      templateName,
      templateLanguage,
    },
  }
}

function readMetaError(payload: unknown): string | undefined {
  if (typeof payload !== 'object' || payload === null || !('error' in payload)) return undefined
  const apiError = payload.error
  if (typeof apiError !== 'object' || apiError === null || !('message' in apiError)) return undefined
  return typeof apiError.message === 'string' ? apiError.message : undefined
}

export async function notifyOwnerOnWhatsApp(enquiry: EnquiryNotification): Promise<NotificationResult> {
  const configResult = readConfig()
  if ('missingVariables' in configResult) return { sent: false, missingVariables: configResult.missingVariables }

  const { config } = configResult
  const response = await fetch(
    `https://graph.facebook.com/${config.graphApiVersion}/${config.phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: config.recipientPhone,
        type: 'template',
        template: {
          name: config.templateName,
          language: { code: config.templateLanguage },
          components: [{
            type: 'body',
            parameters: [
              { type: 'text', text: enquiry.name },
              { type: 'text', text: enquiry.email },
              { type: 'text', text: enquiry.phone },
              { type: 'text', text: enquiry.service },
              { type: 'text', text: enquiry.message },
            ],
          }],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    },
  )

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new Error(`WhatsApp Cloud API returned an invalid response (HTTP ${response.status}).`)
  }

  if (!response.ok) {
    const detail = readMetaError(payload)
    throw new Error(`WhatsApp Cloud API returned HTTP ${response.status}${detail ? `: ${detail}` : '.'}`)
  }

  return { sent: true }
}
