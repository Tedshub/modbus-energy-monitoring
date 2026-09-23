<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Seed 3 operator accounts for the SICEKEL IoT system.
     */
    public function run(): void
    {
        $users = [
            [
                'name' => 'Cahya Pratama',
                'email' => 'cahya@sicekel.my.id',
                'password' => Hash::make('sicekel100_'),
            ],
            [
                'name' => 'Sigit Nugroho',
                'email' => 'sigit@sicekel.my.id',
                'password' => Hash::make('sicekel100_'),
            ],
            [
                'name' => 'Arindra Wicaksana',
                'email' => 'arindra@sicekel.my.id',
                'password' => Hash::make('sicekel100_'),
            ],
        ];

        foreach ($users as $userData) {
            User::updateOrCreate(
                ['email' => $userData['email']],
                [
                    'name' => $userData['name'],
                    'password' => $userData['password'],
                    'email_verified_at' => now(),
                ],
            );
        }
    }
}
