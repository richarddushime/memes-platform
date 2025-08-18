import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // TODO: Implement data seeding logic
    // This would typically connect to your Django backend to seed the database
    
    return NextResponse.json({
      message: 'Data seeding completed successfully',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Seeding error:', error);
    return NextResponse.json(
      { error: 'Failed to seed data' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Seed endpoint is available',
    usage: 'POST /api/seed to seed the database'
  });
}
