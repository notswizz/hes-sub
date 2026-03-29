const MONDAY_API_URL = "https://api.monday.com/v2";
const MONDAY_API_KEY = process.env.MONDAY_API_KEY!;
const SUBITEMS_BOARD_ID = "18403373179";
const PARENT_BOARD_ID = "18403373176";

export const STATUS_ORDER = [
  "Pre-approval",
  "Contacted",
  "SOW Reviewed",
  "Scheduled",
  "Complete",
] as const;

export type WorkStatus = (typeof STATUS_ORDER)[number];

export interface Job {
  id: string;
  name: string;
  status: WorkStatus;
  notes: string;
  completionDate: string;
  parentName: string;
  parentAddress: string;
  parentPhone: string;
  parentCompanyCamLink: string;
  parentCompanyCamText: string;
}

async function mondayQuery(query: string, variables?: Record<string, unknown>) {
  const res = await fetch(MONDAY_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: MONDAY_API_KEY,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`Monday API error: ${res.status}`);
  const data = await res.json();
  if (data.errors) throw new Error(JSON.stringify(data.errors));
  return data;
}

export async function fetchJobs(): Promise<Job[]> {
  // Fetch subitems
  const subitemsResult = await mondayQuery(`{
    boards(ids: [${SUBITEMS_BOARD_ID}]) {
      items_page(limit: 100) {
        items {
          id
          name
          parent_item { id name }
          column_values {
            id
            text
            value
          }
        }
      }
    }
  }`);

  const items = subitemsResult.data.boards[0].items_page.items;

  // Collect unique parent IDs
  const parentIds = [
    ...new Set(
      items
        .map((item: { parent_item?: { id: string } }) => item.parent_item?.id)
        .filter(Boolean)
    ),
  ] as string[];

  // Fetch parent details
  let parentMap: Record<
    string,
    {
      name: string;
      address: string;
      phone: string;
      companyCamLink: string;
      companyCamText: string;
    }
  > = {};

  if (parentIds.length > 0) {
    const parentResult = await mondayQuery(`{
      boards(ids: [${PARENT_BOARD_ID}]) {
        items_page(limit: 100) {
          items {
            id
            name
            column_values {
              id
              text
              value
            }
          }
        }
      }
    }`);

    const parentItems = parentResult.data.boards[0].items_page.items;
    for (const parent of parentItems) {
      const cols: Record<string, string> = {};
      const colValues: Record<string, string> = {};
      for (const col of parent.column_values) {
        cols[col.id] = col.text || "";
        colValues[col.id] = col.value || "";
      }

      let companyCamLink = "";
      let companyCamText = "";
      try {
        const linkVal = JSON.parse(colValues["link_mm0ye123"] || "{}");
        companyCamLink = linkVal.url || cols["link_mm0ye123"] || "";
        companyCamText = linkVal.text || companyCamLink;
      } catch {
        companyCamLink = cols["link_mm0ye123"] || "";
        companyCamText = companyCamLink;
      }

      parentMap[parent.id] = {
        name: parent.name,
        address: cols["text_mm0yf4nk"] || "",
        phone: cols["text_mm0yrd81"] || "",
        companyCamLink,
        companyCamText,
      };
    }
  }

  // Map subitems to jobs
  const jobs: Job[] = items.map(
    (item: {
      id: string;
      name: string;
      parent_item?: { id: string };
      column_values: { id: string; text: string; value: string }[];
    }) => {
      const cols: Record<string, string> = {};
      for (const col of item.column_values) {
        cols[col.id] = col.text || "";
      }

      const parent = item.parent_item?.id
        ? parentMap[item.parent_item.id]
        : null;

      return {
        id: item.id,
        name: item.name,
        status: (cols["color_mm12gex0"] as WorkStatus) || "Pre-approval",
        notes: cols["text_mm128b6c"] || "",
        completionDate: cols["date_mm0y2kyp"] || "",
        parentName: parent?.name || "",
        parentAddress: parent?.address || "",
        parentPhone: parent?.phone || "",
        parentCompanyCamLink: parent?.companyCamLink || "",
        parentCompanyCamText: parent?.companyCamText || "",
      };
    }
  );

  // Sort by status order
  jobs.sort(
    (a, b) =>
      STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
  );

  return jobs;
}

export async function updateJob(
  itemId: string,
  updates: { status?: string; notes?: string; completionDate?: string }
) {
  const colVals: Record<string, unknown> = {};

  if (updates.status !== undefined) {
    colVals["color_mm12gex0"] = { label: updates.status };
  }
  if (updates.notes !== undefined) {
    colVals["text_mm128b6c"] = updates.notes;
  }
  if (updates.completionDate !== undefined) {
    colVals["date_mm0y2kyp"] = { date: updates.completionDate };
  }

  const result = await mondayQuery(
    `mutation ($itemId: ID!, $boardId: ID!, $colVals: JSON!) {
      change_multiple_column_values(item_id: $itemId, board_id: $boardId, column_values: $colVals) {
        id
      }
    }`,
    {
      itemId,
      boardId: SUBITEMS_BOARD_ID,
      colVals: JSON.stringify(colVals),
    }
  );

  return result;
}
