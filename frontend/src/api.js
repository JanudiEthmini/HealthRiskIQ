async function requestJSON(path, options = {}) {

  const response = await fetch(path, {
    ...options,
    credentials: 'same-origin'
  })

  if (!response.ok) {

    let message = `API request failed: ${response.status}`

    try {
      const body = await response.json()

      if (typeof body.detail === 'string') {
        message = body.detail
      }
    } catch {
      // Use the default error message.
    }

    if (
      response.status === 401 &&
      !path.startsWith('/api/auth/')
    ) {
      window.dispatchEvent(
        new Event('healthriskiq:unauthorized')
      )
    }

    const error = new Error(message)
    error.status = response.status

    throw error
  }

  return response.json()
}


export function getJSON(path, signal) {

  return requestJSON(path, { signal })
}


export function postJSON(path, body) {

  return requestJSON(path, {
    method: 'POST',

    headers: {
      'Content-Type': 'application/json'
    },

    body: JSON.stringify(body)
  })
}