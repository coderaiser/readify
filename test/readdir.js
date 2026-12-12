import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {readdir as _readdir} from '../lib/readdir.js';

const noop = () => {};

test('readdir: empty dir', async (t) => {
    const readdir = stub().resolves([]);
    
    const [, result] = await tryToCatch(_readdir, '.', {
        readdir,
    });
    
    t.deepEqual(result, [], 'should return empty array');
    t.end();
});

test('readdir: empty stat', async (t) => {
    const superstat = stub().rejects(Error('some'));
    const readdir = stub().resolves(['hello']);
    
    const [, result] = await tryToCatch(_readdir, '/', {
        readdir,
        superstat,
    });
    
    const expected = [{
        name: 'hello',
        size: 0,
        date: 0,
        owner: 0,
        mode: 0,
        type: 'file',
    }];
    
    t.deepEqual(result, expected, 'should return empty array');
    t.end();
});

test('readdir: result', async (t) => {
    const name = 'hello.txt';
    const mode = 16_893;
    const size = 1024;
    const mtime = new Date();
    const uid = 1000;
    
    const readdir = stub().resolves([
        name,
    ]);
    
    const superstat = stub().resolves({
        isDirectory: noop,
        isSymbolicLink: noop,
        name,
        mode,
        size,
        mtime,
        uid,
    });
    
    const expected = [{
        name,
        size,
        date: mtime,
        owner: uid,
        mode,
        type: 'file',
    }];
    
    const [, result] = await tryToCatch(_readdir, '.', {
        readdir,
        superstat,
    });
    
    t.deepEqual(result, expected, 'should get raw values');
    t.end();
});

test('readdir: result: no error', async (t) => {
    const name = 'hello.txt';
    const mode = 16_893;
    const size = 1024;
    const mtime = new Date();
    const uid = 1000;
    
    const readdir = stub().resolves([
        name,
    ]);
    
    const superstat = stub().resolves({
        isDirectory: noop,
        isSymbolicLink: noop,
        name,
        mode,
        size,
        mtime,
        uid,
    });
    
    const [e] = await tryToCatch(_readdir, '.', {
        readdir,
        superstat,
    });
    
    t.notOk(e, e?.message || 'should not receive error');
    t.end();
});

test('readdir: result: directory link', async (t) => {
    const name = 'hello';
    const mode = 16_893;
    const size = 1024;
    const mtime = new Date();
    const uid = 1000;
    
    const readdir = stub().resolves([
        name,
    ]);
    
    const info = {
        isDirectory: stub().returns(true),
        isSymbolicLink: stub().returns(true),
        name,
        mode,
        size,
        mtime,
        uid,
        ino: 1337,
        dev: 1337,
    };
    
    const superstat = stub().resolves(info);
    
    const expected = [{
        name,
        size,
        date: mtime,
        owner: uid,
        mode,
        type: 'directory-link',
    }];
    
    const [, result] = await tryToCatch(_readdir, '.', {
        readdir,
        superstat,
    });
    
    t.deepEqual(result, expected, 'should get raw values');
    t.end();
});

test('readdir: result: zip link', async (t) => {
    const name = 'hello.zip';
    const mode = 16_893;
    const size = 1024;
    const mtime = new Date();
    const uid = 1000;
    
    const readdir = stub().resolves([
        name,
    ]);
    
    const info = {
        isDirectory: stub().returns(false),
        isSymbolicLink: stub().returns(true),
        name,
        mode,
        size,
        mtime,
        uid,
        ino: 1337,
        dev: 1337,
    };
    
    const superstat = stub().resolves(info);
    
    const expected = [{
        name,
        size,
        date: mtime,
        owner: uid,
        mode,
        type: 'archive-link',
    }];
    
    const [, result] = await tryToCatch(_readdir, '.', {
        readdir,
        superstat,
    });
    
    t.deepEqual(result, expected, 'should get raw values');
    t.end();
});

test('readdir: result: directory link: no error', async (t) => {
    const name = 'hello';
    const mode = 16_893;
    const size = 1024;
    const mtime = new Date();
    const uid = 1000;
    
    const readdir = stub().resolves([
        name,
    ]);
    
    const superstat = stub().resolves({
        isDirectory: stub().returns(true),
        isSymbolicLink: stub().returns(true),
        name,
        mode,
        size,
        mtime,
        uid,
    });
    
    const [e] = await tryToCatch(_readdir, '.', {
        readdir,
        superstat,
    });
    
    t.notOk(e, e?.message || 'should not receive error');
    t.end();
});

const readType = async ({name, isDir = false, isLink = false}) => {
    const readdir = stub().resolves([
        name,
    ]);
    
    const superstat = stub().resolves({
        isDirectory: stub().returns(isDir),
        isSymbolicLink: stub().returns(isLink),
        name,
        mode: 16_893,
        size: 1024,
        mtime: new Date(),
        uid: 1000,
    });
    
    const [, [{type}]] = await tryToCatch(_readdir, '.', {
        readdir,
        superstat,
    });
    
    return type;
};

test('readdir: type: archive: .zip', async (t) => {
    const type = await readType({
        name: 'hello.zip',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive: .fat', async (t) => {
    const type = await readType({
        name: 'hello.fat',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive: .ext2', async (t) => {
    const type = await readType({
        name: 'hello.ext2',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive: .img', async (t) => {
    const type = await readType({
        name: 'hello.img',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive: .tar', async (t) => {
    const type = await readType({
        name: 'hello.tar',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive: .tar.gz', async (t) => {
    const type = await readType({
        name: 'hello.tar.gz',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive: .tar.bz2', async (t) => {
    const type = await readType({
        name: 'hello.tar.bz2',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive: .rar', async (t) => {
    const type = await readType({
        name: 'hello.rar',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive: .dropbox', async (t) => {
    const type = await readType({
        name: 'hello.dropbox',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive: .gdrive', async (t) => {
    const type = await readType({
        name: 'hello.gdrive',
    });
    
    t.equal(type, 'archive');
    t.end();
});

test('readdir: type: archive-link: .tar.gz', async (t) => {
    const type = await readType({
        name: 'hello.tar.gz',
        isLink: true,
    });
    
    t.equal(type, 'archive-link');
    t.end();
});

test('readdir: type: file: hello.gz', async (t) => {
    const type = await readType({
        name: 'hello.gz',
    });
    
    t.equal(type, 'file');
    t.end();
});

test('readdir: type: file: hello.bz2', async (t) => {
    const type = await readType({
        name: 'hello.bz2',
    });
    
    t.equal(type, 'file');
    t.end();
});

test('readdir: type: file: hello.txt', async (t) => {
    const type = await readType({
        name: 'hello.txt',
    });
    
    t.equal(type, 'file');
    t.end();
});

test('readdir: type: file: hello.zip.txt', async (t) => {
    const type = await readType({
        name: 'hello.zip.txt',
    });
    
    t.equal(type, 'file');
    t.end();
});

test('readdir: type: file: hello.tar.xz', async (t) => {
    const type = await readType({
        name: 'hello.tar.xz',
    });
    
    t.equal(type, 'file');
    t.end();
});

test('readdir: type: file: zip', async (t) => {
    const type = await readType({
        name: 'zip',
    });
    
    t.equal(type, 'file');
    t.end();
});

test('readdir: type: file: tar.gz', async (t) => {
    const type = await readType({
        name: 'tar.gz',
    });
    
    t.equal(type, 'file');
    t.end();
});

test('readdir: type: directory: archive extension', async (t) => {
    const type = await readType({
        name: 'hello.tar.gz',
        isDir: true,
    });
    
    t.equal(type, 'directory');
    t.end();
});
