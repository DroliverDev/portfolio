import { NextResponse } from "next/server";
import { getProfile, resetProfile, saveProfile, updateProfile } from "@/services/dataStore";
import * as salesforceService from "@/services/salesforceService.js";

const isSalesforceEnabled = process.env.SALESFORCE_API_MODE === "enabled";

export async function GET() {
  try {
    const data = isSalesforceEnabled
      ? await salesforceService.getProfile()
      : await getProfile();

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch profile", details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();

    const saved = isSalesforceEnabled
      ? await salesforceService.updateProfile(payload)
      : await saveProfile(payload);

    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create profile", details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const payload = await request.json();

    const updated = isSalesforceEnabled
      ? await salesforceService.updateProfile(payload)
      : await updateProfile(payload);

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update profile", details: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    if (isSalesforceEnabled) {
      return NextResponse.json(
        { error: "Delete profile is not implemented for Salesforce mode" },
        { status: 501 }
      );
    }

    const reset = await resetProfile();
    return NextResponse.json(reset, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to reset profile", details: (error as Error).message },
      { status: 500 }
    );
  }
}
