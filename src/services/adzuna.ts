
'use server';

export interface AdzunaJob {
  id: string;
  title: string;
  description: string;
  redirect_url: string;
  company: {
    display_name: string;
  };
  location: {
    display_name: string;
  };
}

export async function fetchJobs(country = 'in'): Promise<AdzunaJob[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;

  if (!appId || !appKey || appId === 'YOUR_ADZUNA_APP_ID' || appKey === 'YOUR_ADZUNA_APP_KEY') {
    console.error("Adzuna API credentials are not configured in .env file. Returning empty job list.");
    // Return an empty array to allow the UI to function without crashing.
    return [];
  }
  
  const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${appId}&app_key=${appKey}&results_per_page=50&what=software%20developer&content-type=application/json`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Adzuna API responded with ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error('Failed to fetch jobs from Adzuna:', error);
    // In case of a network or other error, also return an empty array.
    return [];
  }
}
