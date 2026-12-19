export function foodApi(origin = '') {
  async function request(method, id, fields, suffix = '') {
    if (id !== undefined && !/^[a-f0-9]{24}$/i.test(id)) throw Error('Invalid item ID.');
    const url = origin + '/api/food-items' + (id ? '/' + id : '') + suffix;
    let response;
    try {
      response = await fetch(url, {
        method, signal: AbortSignal.timeout(15000),
        headers: fields ? { 'Content-Type': 'application/json' } : {},
        body: JSON.stringify(fields),
      });
    } catch {
      throw Error('Could not reach FoodFlow. Check your connection and refresh the inventory.');
    }
    if (!response.ok) {
      if (response.status === 409) throw Error('This batch is already complete. Close and refresh to see its history.');
      if (response.status === 404) throw Error('Item no longer available. Close and refresh the inventory.');
      if (response.status === 400) throw Error('Check the item details and try again.');
      if (response.status === 413) throw Error('Item details are too long. Shorten the text and try again.');
      throw Error('Inventory unavailable. Check the API and database, then try again.');
    }
    if (response.status === 204 && method === 'DELETE') return;
    const data = await response.json().catch(() => null);
    const valid = suffix === '/analytics'
      ? Array.isArray(data?.categories) && Number.isFinite(data.wastePercentage)
      : method === 'GET' ? Array.isArray(data) : !!data?._id;
    if (!valid) throw Error('Unexpected inventory response.');
    return data;
  }
  return {
    list: () => request('GET'),
    history: () => request('GET', undefined, undefined, '/history'),
    analytics: () => request('GET', undefined, undefined, '/analytics'),
    complete: (id, status) => request('PATCH', id, { status }, '/complete'),
    create: fields => request('POST', undefined, fields),
    edit: (id, fields) => request('PUT', id, fields),
    remove: id => request('DELETE', id),
  };
}
