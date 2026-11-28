<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ExplorePagesTest extends TestCase
{
    use RefreshDatabase;
    public function test_explore_index_renders_all_places_by_default(): void
    {
        $this->get('/explore')
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                ->component('ExplorePage')
                ->where('initialTown', 'all')
            );
    }

    #[DataProvider('townProvider')]
    public function test_explore_town_pages_pre_filter_to_requested_town(string $town): void
    {
        $this->get("/explore/{$town}")
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                ->component('ExplorePage')
                ->where('initialTown', $town)
            );
    }

    public static function townProvider(): array
    {
        return [
            ['honnavar'],
            ['kumta'],
            ['gokarna'],
            ['bhatkal'],
        ];
    }

    public function test_explore_place_detail_renders_for_valid_town_and_slug(): void
    {
        $this->get('/explore/gokarna/om-beach')
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                ->component('ExplorePlaceDetail')
                ->where('town', 'gokarna')
                ->where('slug', 'om-beach')
            );
    }

    public function test_explore_place_detail_returns_404_for_unknown_place(): void
    {
        $this->get('/explore/gokarna/non-existent-place')
            ->assertNotFound();
    }
}
