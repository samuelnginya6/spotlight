// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SpotLight — Pay to feature your project on-chain
contract SpotLight {
    struct Feature {
        address submitter;
        string name;
        string url;
        string description;
        string category;
        uint256 paid;
        uint256 featuredUntil;
        uint256 createdAt;
    }

    Feature[] public features;
    mapping(address => uint256[]) public myFeatures;
    address public owner;
    uint256 public constant MIN_FEE = 0.001 ether; // 0.001 USDC
    uint256 public constant FEE_PER_DAY = 0.0005 ether;
    uint256 public totalCollected;

    event Featured(uint256 indexed id, address submitter, string name, uint256 featuredUntil);

    constructor() { owner = msg.sender; }

    function feature(
        string calldata name,
        string calldata url,
        string calldata description,
        string calldata category,
        uint256 durationDays
    ) external payable returns (uint256) {
        require(durationDays >= 1 && durationDays <= 30, "1-30 days");
        uint256 required = MIN_FEE + FEE_PER_DAY * durationDays;
        require(msg.value >= required, "Insufficient fee");
        require(bytes(name).length > 0, "No name");
        require(bytes(url).length > 0, "No URL");
        uint256 id = features.length;
        uint256 until = block.timestamp + durationDays * 1 days;
        features.push(Feature(msg.sender, name, url, description, category, msg.value, until, block.timestamp));
        myFeatures[msg.sender].push(id);
        totalCollected += msg.value;
        emit Featured(id, msg.sender, name, until);
        return id;
    }

    function getActive(uint256 count) external view returns (
        address[] memory submitters, string[] memory names, string[] memory urls,
        string[] memory descriptions, string[] memory categories,
        uint256[] memory paids, uint256[] memory featuredUntils
    ) {
        uint256 len = features.length;
        uint256 active = 0;
        for (uint256 i = 0; i < len; i++) if (features[i].featuredUntil >= block.timestamp) active++;
        uint256 n = count > active ? active : count;
        submitters = new address[](n); names = new string[](n); urls = new string[](n);
        descriptions = new string[](n); categories = new string[](n);
        paids = new uint256[](n); featuredUntils = new uint256[](n);
        uint256 j = 0;
        for (uint256 i = len; i > 0 && j < n; i--) {
            Feature storage f = features[i - 1];
            if (f.featuredUntil >= block.timestamp) {
                submitters[j] = f.submitter; names[j] = f.name; urls[j] = f.url;
                descriptions[j] = f.description; categories[j] = f.category;
                paids[j] = f.paid; featuredUntils[j] = f.featuredUntil;
                j++;
            }
        }
    }

    function withdraw() external {
        require(msg.sender == owner, "Not owner");
        (bool ok,) = owner.call{value: address(this).balance}("");
        require(ok, "Failed");
    }

    function total() external view returns (uint256) { return features.length; }
}
