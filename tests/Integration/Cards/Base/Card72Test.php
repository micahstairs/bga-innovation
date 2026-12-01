<?php

namespace Integration\Cards\Base;

use Integration\Cards\BaseCardIntegrationTest;

class Card72Test extends BaseCardIntegrationTest
{
  // https://boardgamearena.com/bug?id=259586: Sanitation's demand must exchange the TWO highest
  // cards in the opponent's hand. The selection engine pins 'highest' to the single highest age
  // present, so without a refreshing selection the opponent only transferred their highest-age
  // card(s) when their two highest cards had different ages.
  public function test_demandTransfersTwoHighestCardsOfDifferentAges_fourthEdition()
  {
    $launcherId = self::getActivePlayerId();
    $opponentId = self::getNonActivePlayerId();

    // Mirror the bug report: the launcher has no cards in hand and the opponent has a 10 and two 8s.
    self::setHandSize(0, $launcherId);
    self::setHandSize(0, $opponentId);
    self::debugTransfer(97, 'draw', $opponentId); // a 10
    self::debugTransfer(75, 'draw', $opponentId); // an 8
    self::debugTransfer(76, 'draw', $opponentId); // another 8

    self::dogma(null, $launcherId);

    // Resolve the demand and the launcher's non-demand choice.
    $safety = 0;
    while (self::getCurrentStateName() === 'selectionMove' && $safety++ < 10) {
      $selectableCards = self::getSelectedCards();
      if (count($selectableCards) > 0) {
        self::selectCard(intval($selectableCards[0]['id']));
      } else if (self::getSpecialChoiceType() !== '') {
        self::selectSpecialChoice();
      } else {
        self::pass();
      }
    }

    // The launcher received both the 10 and one of the 8s, and gave nothing back (their hand was empty).
    self::assertEquals(2, self::countCards('hand', $launcherId), 'Launcher should receive the two highest cards');
    self::assertEquals(1, self::countCards('hand', $opponentId), 'Opponent should keep one 8');

    $launcherHandIds = array_map(fn($card) => intval($card['id']), self::getCards('hand', $launcherId));
    sort($launcherHandIds);
    self::assertContains(97, $launcherHandIds, 'Launcher should have received the 10');
    self::assertTrue(in_array(75, $launcherHandIds) || in_array(76, $launcherHandIds), 'Launcher should have received one of the 8s');
  }
}
