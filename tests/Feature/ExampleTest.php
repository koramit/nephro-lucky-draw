<?php

use Inertia\Testing\AssertableInertia as Assert;

test('the home page requires login', function () {
    $this->get(route('home'))->assertRedirect(route('login'));
});

test('guests can try the demo', function () {
    $this->get(route('home', ['demo' => 1]))->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('welcome')->where('demo', true)->where('demoEnabled', true));
});

test('production guests requesting the demo are sent to login with the demo disabled', function () {
    $this->app->detectEnvironment(fn () => 'production');

    $this->get(route('home', ['demo' => 1]))->assertRedirect(route('login'));
    $this->get(route('login'))->assertInertia(fn (Assert $page) => $page->where('demoEnabled', false));
});
