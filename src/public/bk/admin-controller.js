// Page code for the single admin page (/bk-admin-access, one <bk-admin> element with Access / Collections / Artworks tabs):
//   import { initAdmin } from 'public/bk/admin-controller';
//   $w.onReady(() => initAdmin($w('#adminAccess')));
import {
    getOverview, listAccess, setAccessStatus,
    listCollections, getCollectionForEdit, saveCollection, setCollectionVisible, deleteCollection,
    listArtworks, getArtworkForEdit, saveArtwork, setArtworkVisible, takeDownArtwork, deleteArtwork,
    checkSku, getSuggestions
} from 'backend/dashboard.web';
import { getUploadUrl, getFileInfo } from 'backend/dashboard-upload.web';
import { connect } from 'public/bk/bridge';

const ADMIN_API = {
    getOverview, listAccess, setAccessStatus,
    listCollections, getCollectionForEdit, saveCollection, setCollectionVisible, deleteCollection,
    listArtworks, getArtworkForEdit, saveArtwork, setArtworkVisible, takeDownArtwork, deleteArtwork,
    checkSku, getSuggestions, getUploadUrl, getFileInfo
};

export function initAdmin(element) {
    connect(element, ADMIN_API);
}
