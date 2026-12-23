<?php

namespace Integration\Cards\Echoes;

use Integration\Cards\BaseCardIntegrationTest;
use Innovation\Enums\Colors;
use Innovation\Enums\Directions;
use Innovation\Enums\Locations;

class Card373Test extends BaseCardIntegrationTest
{
  // Clock (4th edition):
  //   - ECHO: You may splay your color with the most cards right.
  //   - I DEMAND you transfer all cards of value equal to the number of visible cards of the color
  //     of my choice on my board from your hand and your score pile to my score pile! Junk an
  //     available achievement of that value!

  public function test_demandOnlyOffersColorsOnLaunchersBoard_fourthEdition_echoes()
  {
    $launcherId = self::getActivePlayerId();
    $opponentId = self::getNonActivePlayerId();
    $clockColor = intval(self::getCard(373)['color']);
    $otherColor = self::meldTwoCardsOfAnotherColor($clockColor);
    self::debugSplay($otherColor, Directions::LEFT);

    self::setHandSize(0, $opponentId);
    $two = self::drawBaseCard(2, $opponentId);
    $three = self::drawBaseCard(3, $opponentId);
    $scoredTwo = self::scoreFromDeck(2, $opponentId);

    self::dogma(null, $launcherId);
    self::pass(); // decline the echo effect's splay

    self::assertEquals('choose_color', self::getSpecialChoiceType());
    self::assertEquals($launcherId, self::getActivePlayerId());
    self::assertEqualsCanonicalizing([$clockColor, $otherColor], self::getGlobalVariableAsArray('color_array'));

    self::chooseSpecial($otherColor);
    self::executeInteractions(); // junk an available achievement of value 2

    self::assertDogmaComplete();
    self::assertCardInLocation(intval($two['id']), Locations::SCORE, $launcherId);
    self::assertCardInLocation(intval($scoredTwo['id']), Locations::SCORE, $launcherId);
    self::assertCardInLocation(intval($three['id']), Locations::HAND, $opponentId);
  }

  public function test_demandHasNoEffectWhenLaunchersBoardIsEmpty_fourthEdition_echoes()
  {
    $launcherId = self::getActivePlayerId();
    $opponentId = self::getNonActivePlayerId();
    self::meldTwoCardsOfAnotherColor(intval(self::getCard(373)['color']));
    $achievements = self::countCards(Locations::AVAILABLE_ACHIEVEMENTS, 0);

    self::dogma(null, $launcherId);
    // Empty the launcher's board while the echo effect is waiting on them, so that it's empty by the time of the demand
    foreach (self::getCards(Locations::BOARD, $launcherId) as $card) {
      self::debugTransfer(intval($card['id']), 'draw', $launcherId);
    }
    self::pass(); // decline the echo effect's splay

    self::assertDogmaComplete();
    self::assertEquals(2, self::countCards(Locations::HAND, $opponentId));
    self::assertEquals(0, self::countCards(Locations::SCORE, $launcherId));
    self::assertEquals($achievements, self::countCards(Locations::AVAILABLE_ACHIEVEMENTS, 0));
  }

  /* Melds two base cards of the same color, different from the specified one, and returns that color */
  private function meldTwoCardsOfAnotherColor(int $color): int
  {
    $otherColor = $color === Colors::RED ? Colors::BLUE : Colors::RED;
    $numMelded = 0;
    foreach (self::getCards(Locations::DECK) as $card) {
      if ($numMelded < 2 && intval($card['color']) === $otherColor && intval($card['type']) === 0) {
        self::debugTransfer(intval($card['id']), 'meld');
        $numMelded++;
      }
    }
    return $otherColor;
  }
}
