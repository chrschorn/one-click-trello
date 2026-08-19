import {oneClickSendToTrello} from '/js/oneclicktrello.js';

const boardSelect = document.getElementById('boardSelect');
const listSelect = document.getElementById('listSelect');
const sendButton = document.getElementById('sendButton');
const cancelButton = document.getElementById('cancelButton');

function fillSelect(select, items, emptyText) {
    select.innerHTML = '';
    if (items.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = emptyText;
        select.appendChild(option);
        return;
    }

    items.forEach(function(item) {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = item.name;
        select.appendChild(option);
    });
}

function loadBoards() {
    fillSelect(boardSelect, [], 'Loading...');
    chrome.runtime.sendMessage({type: 'getBoards'}, function(boards) {
        const openBoards = (boards || []).filter(function(board) { return !board.closed; });
        fillSelect(boardSelect, openBoards, 'No boards found');
        boardSelect.disabled = openBoards.length === 0;
        sendButton.disabled = true;
    });
}

function loadLists() {
    const boardId = boardSelect.value;
    fillSelect(listSelect, [], 'Loading...');
    listSelect.disabled = true;
    sendButton.disabled = true;

    chrome.runtime.sendMessage({type: 'getLists', boardId: boardId}, function(lists) {
        const openLists = (lists || []).filter(function(list) { return !list.closed; });
        fillSelect(listSelect, openLists, 'No lists found');
        listSelect.disabled = false;
        sendButton.disabled = openLists.length === 0;
    });
}

function send() {
    chrome.storage.local.get('askSave', function(data) {
        const payload = data && data.askSave;
        if (!payload) {
            window.close();
            return;
        }

        const listId = listSelect.value;
        payload.info = payload.info || {};
        payload.info.target = {listId: listId};
        const result = oneClickSendToTrello(payload.tab, payload.info, payload.withLink !== false);
        chrome.storage.local.remove('askSave');

        if (result && typeof result.then === 'function') {
            result.then(function() {
                window.close();
            });
        } else {
            window.close();
        }
    });
}

boardSelect.addEventListener('change', loadLists);
sendButton.addEventListener('click', send);
cancelButton.addEventListener('click', function() {
    chrome.storage.local.remove('askSave');
    window.close();
});

document.addEventListener('DOMContentLoaded', loadBoards);
