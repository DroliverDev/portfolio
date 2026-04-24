import { NextResponse } from "next/server";
import {
  createSkill,
  deleteSkill,
  listSkills,
  updateSkill,
} from "@/services/dataStore";
import * as salesforceService from "@/services/salesforceService.js";
import type { Skill } from "@/types/dashboard";

const isSalesforceEnabled = process.env.SALESFORCE_API_MODE === "enabled";

export async function GET() {
  try {
    const skills = isSalesforceEnabled
      ? await salesforceService.getSkills()
      : await listSkills();

    return NextResponse.json(skills, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch skills", details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Skill;

    if (!payload.id || !payload.name || !payload.name_en || !payload.category) {
      return NextResponse.json({ error: "Invalid skill payload" }, { status: 400 });
    }

    const created = isSalesforceEnabled
      ? await salesforceService.createSkill(payload)
      : await createSkill(payload);

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create skill", details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const payload = (await request.json()) as Partial<Skill> & { id?: string };

    if (!payload.id) {
      return NextResponse.json({ error: "Skill id is required" }, { status: 400 });
    }

    const updated = isSalesforceEnabled
      ? await salesforceService.updateSkill(payload)
      : await updateSkill(payload.id, payload);

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update skill", details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const payload = (await request.json()) as { id?: string };

    if (!payload.id) {
      return NextResponse.json({ error: "Skill id is required" }, { status: 400 });
    }

    const deleted = isSalesforceEnabled
      ? await salesforceService.deleteSkill(payload)
      : await deleteSkill(payload.id);

    return NextResponse.json(deleted, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete skill", details: (error as Error).message },
      { status: 500 }
    );
  }
}
