'use strict';

const express = require('express');
const { run, get, all } = require('../db');
const { requireUser } = require('../lib/auth');
const { bad, notFound, forbidden, text } = require('../lib/http');

const router = express.Router();
router.use(requireUser);

const serializeMessage = (row) => ({
  id: row.id,
  conversationId: row.conversation_id,
  senderId: row.sender_id,
  body: row.body,
  createdAt: row.created_at,
  readAt: row.read_at,
});

/** Load a conversation the signed-in user takes part in. */
function participantConversation(id, user) {
  const convo = get('SELECT * FROM conversations WHERE id = ?', id);
  if (!convo) throw notFound('That conversation no longer exists.');
  if (convo.buyer_id !== user.id && convo.seller_id !== user.id) {
    throw forbidden('That conversation is not yours.');
  }
  return convo;
}

router.get('/', (req, res) => {
  const rows = all(
    `SELECT c.*,
            l.title AS listing_title,
            l.price_cents, l.currency, l.status AS listing_status,
            (SELECT url FROM listing_images WHERE listing_id = l.id ORDER BY position, id LIMIT 1)
              AS listing_image,
            buyer.name  AS buyer_name,
            seller.name AS seller_name,
            (SELECT body FROM messages WHERE conversation_id = c.id ORDER BY id DESC LIMIT 1)
              AS last_message,
            (SELECT COUNT(*) FROM messages m
              WHERE m.conversation_id = c.id AND m.sender_id != ? AND m.read_at IS NULL)
              AS unread
       FROM conversations c
       JOIN listings l   ON l.id = c.listing_id
       JOIN users buyer  ON buyer.id = c.buyer_id
       JOIN users seller ON seller.id = c.seller_id
      WHERE c.buyer_id = ? OR c.seller_id = ?
      ORDER BY c.last_message_at DESC`,
    req.user.id,
    req.user.id,
    req.user.id
  );

  res.json({
    conversations: rows.map((r) => ({
      id: r.id,
      listing: {
        id: r.listing_id,
        title: r.listing_title,
        price: r.price_cents / 100,
        currency: r.currency,
        status: r.listing_status,
        coverImage: r.listing_image,
      },
      role: r.buyer_id === req.user.id ? 'buyer' : 'seller',
      withUser: {
        id: r.buyer_id === req.user.id ? r.seller_id : r.buyer_id,
        name: r.buyer_id === req.user.id ? r.seller_name : r.buyer_name,
      },
      lastMessage: r.last_message,
      lastMessageAt: r.last_message_at,
      unread: r.unread,
    })),
  });
});

/** Start (or reuse) the conversation between this buyer and a listing's seller. */
router.post('/', (req, res) => {
  const listing = get('SELECT * FROM listings WHERE id = ?', req.body.listingId);
  if (!listing) throw notFound('That listing no longer exists.');
  if (listing.seller_id === req.user.id) throw bad('That is your own listing.');

  let convo = get(
    'SELECT * FROM conversations WHERE listing_id = ? AND buyer_id = ?',
    listing.id,
    req.user.id
  );
  if (!convo) {
    const { lastInsertRowid } = run(
      'INSERT INTO conversations (listing_id, buyer_id, seller_id) VALUES (?, ?, ?)',
      listing.id,
      req.user.id,
      listing.seller_id
    );
    convo = get('SELECT * FROM conversations WHERE id = ?', lastInsertRowid);
  }

  const body = text(req.body.body, 'Message', { max: 2000 });
  if (body) {
    run('INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)',
      convo.id, req.user.id, body);
    run(`UPDATE conversations SET last_message_at = datetime('now') WHERE id = ?`, convo.id);
  }
  res.status(201).json({ conversationId: convo.id });
});

router.get('/:id', (req, res) => {
  const convo = participantConversation(req.params.id, req.user);
  run(
    `UPDATE messages SET read_at = datetime('now')
      WHERE conversation_id = ? AND sender_id != ? AND read_at IS NULL`,
    convo.id,
    req.user.id
  );
  const otherId = convo.buyer_id === req.user.id ? convo.seller_id : convo.buyer_id;
  const other = get('SELECT id, name, avatar_url FROM users WHERE id = ?', otherId);
  const listing = get('SELECT id, title, price_cents, currency, status FROM listings WHERE id = ?',
    convo.listing_id);

  res.json({
    conversation: {
      id: convo.id,
      role: convo.buyer_id === req.user.id ? 'buyer' : 'seller',
      withUser: { id: other.id, name: other.name, avatarUrl: other.avatar_url },
      listing: {
        id: listing.id,
        title: listing.title,
        price: listing.price_cents / 100,
        currency: listing.currency,
        status: listing.status,
      },
    },
    messages: all(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY id ASC',
      convo.id
    ).map(serializeMessage),
  });
});

router.post('/:id/messages', (req, res) => {
  const convo = participantConversation(req.params.id, req.user);
  const body = text(req.body.body, 'Message', { required: true, max: 2000 });
  const { lastInsertRowid } = run(
    'INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)',
    convo.id,
    req.user.id,
    body
  );
  run(`UPDATE conversations SET last_message_at = datetime('now') WHERE id = ?`, convo.id);
  res.status(201).json({
    message: serializeMessage(get('SELECT * FROM messages WHERE id = ?', lastInsertRowid)),
  });
});

module.exports = router;
