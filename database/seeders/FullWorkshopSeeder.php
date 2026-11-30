<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\Registration;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class FullWorkshopSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $start = today()->addWeek()->setTime(10, 0);
            $event = Event::firstOrCreate(['title' => 'Cebu Frontend Workshop (Full)'], [
                'description' => 'A hands-on session on building responsive event pages.',
                'venue' => 'Cebu IT Park, Workshop Room',
                'starts_at' => $start,
                'ends_at' => $start->copy()->addHours(2),
                'capacity' => 30,
                'status' => 'published',
            ]);
            $event = Event::whereKey($event->id)->lockForUpdate()->firstOrFail();
            $taken = $event->occupiedSpots()->pluck('seat')->all();
            foreach (range('A','F') as $table) {
                foreach (range(1,5) as $number) {
                    $seat = $table.$number;
                    if (in_array($seat, $taken, true)) continue;
                    $event->registrations()->create([
                        'full_name' => "Workshop demo $seat", 'email' => strtolower("workshop-$seat@example.test"),
                        'mobile' => '09000000000', 'seat' => $seat, 'registered_at' => now(),
                        'status' => 'confirmed', 'ticket_code' => Registration::newTicketCode(),
                    ]);
                }
            }
        });
    }
}
