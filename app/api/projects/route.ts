import { NextResponse } from "next/server";
import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
} from "@/services/dataStore";
import * as salesforceService from "@/services/salesforceService.js";
import type { Project } from "@/types/dashboard";

const isSalesforceEnabled = process.env.SALESFORCE_API_MODE === "enabled";

export async function GET() {
  try {
    const projects = isSalesforceEnabled
      ? await salesforceService.getProjects()
      : await listProjects();

    return NextResponse.json(projects, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch projects", details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Project;

    if (!payload.id || !payload.name || !payload.description) {
      return NextResponse.json({ error: "Invalid project payload" }, { status: 400 });
    }

    const created = isSalesforceEnabled
      ? await salesforceService.createProject(payload)
      : await createProject(payload);

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create project", details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const payload = (await request.json()) as Partial<Project> & { id?: string };

    if (!payload.id) {
      return NextResponse.json({ error: "Project id is required" }, { status: 400 });
    }

    const updated = isSalesforceEnabled
      ? await salesforceService.updateProject(payload)
      : await updateProject(payload.id, payload);

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update project", details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const payload = (await request.json()) as { id?: string };

    if (!payload.id) {
      return NextResponse.json({ error: "Project id is required" }, { status: 400 });
    }

    const deleted = isSalesforceEnabled
      ? await salesforceService.deleteProject(payload)
      : await deleteProject(payload.id);

    return NextResponse.json(deleted, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete project", details: (error as Error).message },
      { status: 500 }
    );
  }
}
