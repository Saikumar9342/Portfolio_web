import { NextResponse } from "next/server";
// Production-safe staging build has no data-seeding endpoint. Use explicit offline emulator fixtures instead.
export async function GET(){return NextResponse.json({ok:false,error:"Seeding unavailable"},{status:404});}
